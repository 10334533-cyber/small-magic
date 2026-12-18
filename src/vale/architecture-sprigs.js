// Planting is attached to the physical masonry after the street and
// bridges are in place. No visual bed enters the collision or loot model.
import { bouquet, ivy, meadowSprig } from './architecture-ivy.js';

const quarterTurn = Math.PI / 2;
const cream = '#fff3d5',
  cornflower = '#748fff',
  sunny = '#ffd148',
  pink = '#fb96c1',
  violet = '#ac81ea';
const colours = [cream, cornflower, sunny, pink, violet];

// Local zero is the bottom edge of a face. U follows the course of the
// stone, V is height, W projects out of the wall. Carry the small gradient
// of a bridge parapet through to its plants, even on a sloping approach.
function bed(ctx, id, quarterTurns = 0) {
  const p = ctx.destruction.parts.get(id);
  if (!p) return;
  const turn = quarterTurns * quarterTurn;
  const yaw = Math.atan2(p.ax[8], p.ax[10]) + turn;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const out = (quarterTurns % 2 === 0 ? p.d : p.w) * 0.5;
  const slope = p.ax[1] * Math.cos(turn);
  let count = 0;
  function patch(geometry, u, v, w, width, height, depth, color, a, detail) {
    const x = p.x + c * u + s * (w + out),
      z = p.z - s * u + c * (w + out);
    const y = p.y - p.h * 0.5 + v + slope * u;
    ctx.destruction.add({
      id: 'plant/' + id + '/' + quarterTurns + '/' + count++,
      x,
      y,
      z,
      w: width,
      h: height,
      d: depth,
      color,
      yaw: yaw + a,
      geometry,
      mat: 'bouquet',
      role: 'trim',
      trim: true,
      detail,
      solid: false,
      parent: p.id,
    });
  }
  function fringe(u, top, w, width, height, hue = '#6b922e', a = 0, detail = 1) {
    patch(ivy, u, top - height * 0.5, w, width, height, 0.284 + width * 0.235, hue, a, detail);
  }
  function bloom(u, v, w, width, height, hue, a = 0, detail = 1) {
    patch(bouquet, u, v, w, width, height, width * 0.79, hue, a, detail);
  }
  function seam(u, v, w, width, height, hue, a = 0, detail = 1) {
    if (v === null) {
      const x = p.x + c * u + s * (w + out),
        z = p.z - s * u + c * (w + out);
      const base = ctx.world.ground(x, z);
      // The quay stands slightly proud of the cobbles.
      const dock = id.startsWith('bellbridge/candle/') || id.startsWith('bellbridge/spicer/');
      const surface = dock ? Math.max(base, ctx.destruction.parts.get('bellbridge/quay/0')?.top ?? base) : base;
      v = surface - (p.y - p.h * 0.5) - slope * u;
    }
    patch(meadowSprig, u, v + height * 0.39, w, width, height, Math.min(0.44, width * 0.65), hue, a, detail);
  }
  return { p, fringe, bloom, seam };
}

function shop(ctx, lot) {
  const { id, variant } = lot;
  const street = lot.style === 'merchant';
  const k = variant % 2 ? 1 : -1;
  const lane = id === 'bellbridge/baker' || id === 'bellbridge/weaver';
  const canal = id === 'bellbridge/candle' || id === 'bellbridge/spicer';
  const market = lane || canal;
  const flower = lane ? (k === 1 ? cornflower : pink) : colours[(variant + 1) % 5];
  const frame = (part, side = k) => bed(ctx, id + '/ground-front-' + (side > 0 ? 'e-' : 'w-') + part);
  const outer = frame('outer'),
    jamb = frame('inner'),
    other = frame('outer', -k);
  if (!outer || !jamb || !other) return;

  // Sheep sorrel and pavement daisies take hold between the feet of the
  // displays, with the thickest grass under the drain pipes.
  outer.seam(k * 0.08, null, 0.163, 0.741, 0.411, cream, -k * 0.538, market ? 1 : 2);
  other.seam(-k * 0.033, null, 0.14, 0.607, 0.297, flower, k * 0.261, 2);
  jamb.seam(k * 0.03, null, 0.235, 0.548, 0.29, flower, -k * 0.705, market ? 1 : 2);
  const cart = bed(ctx, id + '/display');
  if (cart) {
    cart.seam(0.228 * k, null, 0.066, 0.829, 0.251, cream, -k * 0.137, market ? 1 : 2);
    if (market) {
      cart.seam(-0.568 * k, null, 0.099, 0.564, 0.286, flower, -k * 0.45, 2);
      cart.seam(0.688 * k, null, 0.025, 0.587, 0.336, flower, -k * 0.877, 3);
    }
  }
  // A smaller drift turns the corner into the side street. Keep it clear
  // of the alley windows and the two open faces of the shop.
  const flank = bed(ctx, id + '/side-0-' + k + '-1', k);
  if (flank) {
    flank.seam(-k * 0.91, null, 0.133, 1.16, 0.373, cream, -0.037, 2);
    flank.seam(k * 0.41, null, 0.15, 0.755, 0.306, flower, 0.188, 3);
  }
  if (!street) {
    if (variant % 2 === 0) other.fringe(0, 2.478, 0.147, 0.526, 0.911, '#63863e', 0.049, 2);
    // Back of the chandler's, facing the covered winch and fish dock.
    if (id === 'saltwind/ropewalk') {
      // The net-mender's side trough faces the working quay. No plant
      // crosses the rope hooks, lamp or adjacent side exit.
      const trough = bed(ctx, id + '/side-0-1--1', 1);
      if (trough) {
        trough.bloom(0.346, 1.081, 0.241, 0.784, 0.723, cream, 0.297);
        trough.bloom(-0.276, 1.061, 0.284, 0.719, 0.647, cornflower, -0.105);
        trough.bloom(0.051, 1.124, 0.197, 0.581, 0.706, violet, 0.133, 2);
        trough.fringe(0.538, 1.013, 0.385, 0.525, 0.692, '#608339', 0.059, 2);
        trough.seam(1.362, null, 0.143, 0.953, 0.464, cream, 0.056, 2);
        trough.seam(1.71, null, 0.125, 0.426, 0.278, cornflower, 0.284, 3);
      }
      const corner = bed(ctx, id + '/ground-back-w-outer', 2);
      if (corner) {
        corner.fringe(-0.017, 2.516, 0.138, 0.484, 1.567, '#638636', 0.117, 2);
        corner.bloom(0.04, 2.168, 0.18, 0.41, 0.451, cream, 0.431, 3);
        corner.seam(0, null, 0.139, 0.813, 0.468, cornflower, -0.23);
      }
      const back = bed(ctx, id + '/ground-back-w-sill', 2);
      if (back) {
        back.seam(-0.359, null, 0.086, 0.892, 0.371, cream, 0.36, 2);
        back.seam(0.419, null, 0.127, 0.759, 0.292, cornflower, 0.45, 3);
      }
    }
    return;
  }
  if (!lane) {
    const lead = variant % 3 === 0 ? outer : other;
    lead.fringe((lead === outer ? k : -k) * 0.058, 2.539, 0.128, 0.564, canal ? 1.728 : 1.296, '#719336', 0.059, canal ? 1 : 2);
    lead.bloom(0.006, 2.398, 0.145, 0.394, 0.444, flower, -k * 0.44, 2);
    if (canal) {
      lead.fringe(0.053, 2.182, 0.215, 0.444, 1.446, '#9cb83a', 0.144, 2);
      lead.bloom(0.033, 1.977, 0.214, 0.392, 0.35, cream, 0.473, 3);
    }
    return;
  }
  // Lantern Row. The flowers follow the pier beside the shop doorway.
  // The overhang at the top is a shallow return, leaving the open panes,
  // emblems and the baker's tall wicker basket legible from the street.
  const near = -k;
  const returnPost = frame('inner', near);
  if (returnPost) {
    returnPost.fringe(near * 0.03, 2.575, 0.161, 0.489, k === 1 ? 1.27 : 1.69, '#5f822c', 0.179 * k);
    returnPost.bloom(near * 0.052, 2.199, 0.196, 0.419, 0.384, k === 1 ? cream : pink, 0.171 * k, 2);
    returnPost.seam(near * 0.066, null, 0.16, 0.541, 0.32, cream, 0.254 * k);
  }
  const ledge = frame('sill', near);
  if (ledge) {
    ledge.seam(-0.441 * k, null, 0.173, 0.74, 0.334, cream, 0.301 * k);
    ledge.seam(-0.022 * k, null, 0.141, 0.698, 0.429, flower, 0.127 * k, 2);
    ledge.seam(0.511 * k, null, 0.176, 0.84, 0.282, cream, -0.139 * k, 2);
    if (k === 1) {
      ledge.fringe(-0.351, 0.721, 0.436, 0.69, 0.642, '#809f37', -0.369);
      ledge.fringe(-0.149, 0.695, 0.406, 0.529, 0.39, '#496e2a', 0.245, 2);
    }
  }
  jamb.fringe(0.026 * k, 2.594, 0.228, 0.521, k === 1 ? 1.603 : 0.867, '#568437', near * 0.482);
  jamb.fringe(0.016 * k, 2.554, 0.265, 0.513, k === 1 ? 1.268 : 0.706, '#9ab238', near * 0.757, 2);
  jamb.bloom(0.018 * k, 2.417, 0.268, 0.434, 0.396, cream, near * 0.86, 2);
  jamb.bloom(0.084 * k, 2.192, 0.253, 0.281, 0.349, k === 1 ? cream : violet, near * 0.551, 3);
  outer.fringe(k * 0.055, 2.549, 0.142, 0.609, k === 1 ? 0.769 : 1.712, '#5a812e', near * 0.146);
  outer.fringe(-k * 0.034, 2.418, 0.214, 0.394, k === 1 ? 0.608 : 1.245, '#9dbc4b', near * 0.354, 2);
  outer.bloom(0.035 * k, 2.243, 0.192, 0.436, 0.44, flower, near * 0.645, 2);

  // The pots are fixed to the jambs on small shelves. Let the full, warm
  // outer posies turn towards approaching travellers on either side.
  const rim = k === 1 ? 0.783 : 0.867;
  jamb.bloom(0.029 * k, rim + 0.1, 0.424, 0.576, 0.512, flower, near * 0.263);
  jamb.fringe(-0.006 * k, rim, 0.524, 0.312, 0.354, '#709839', near * 0.591, 2);
  jamb.seam(k * 0.062, null, 0.496, 0.497, 0.239, cream, near * 0.846, 2);
  jamb.seam(k * 0.072, null, 0.427, 0.598, 0.397, flower, near * 0.562, 2);
  jamb.bloom(k * 0.026, rim - 0.019, 0.538, 0.546, 0.486, k === 1 ? cream : sunny, near * 1.159, 2);
  if (k === -1) {
    jamb.bloom(0.019, 1.935, 0.541, 0.62, 0.519, pink, near * 0.398);
    jamb.fringe(-0.049, 1.881, 0.576, 0.513, 0.543, '#96af3c', near * 0.68);
    jamb.bloom(0.053, 1.867, 0.671, 0.392, 0.414, cream, near * 0.713, 2);
  }
  const corner = bed(ctx, id + '/loft-front-' + (k === 1 ? 'e' : 'w') + '-outer');
  const sill = bed(ctx, id + '/loft-front-' + (k === 1 ? 'e' : 'w') + '-sill');
  if (corner) {
    corner.fringe(0.041, 1.427, 0.157, 0.789, 1.726, '#50773b', near * 0.184);
    corner.fringe(0.047, 1.103, 0.203, 0.51, 1.139, '#94b838', near * 0.529, 2);
    corner.bloom(0.031, 0.947, 0.237, 0.53, 0.716, cream, near * 0.756, 2);
    // A hanging basket is centred just below this bracket.
    corner.fringe(k * 0.149, 0.659, 0.748, 0.774, 0.891, '#749731', near * 0.634);
    corner.bloom(k * 0.137, 0.778, 0.655, 0.887, 0.819, flower, near * 1.17);
    corner.bloom(k * 0.067, 0.787, 0.714, 0.563, 0.601, cream, near * 0.714, 2);
  }
  if (sill) {
    sill.fringe(-k * 0.392, 0.716, 0.461, 0.731, 0.814, '#739330', near * 0.219);
    sill.fringe(0.219 * k, 0.721, 0.464, 0.609, 0.572, '#9abc39', near * 0.074, 2);
    sill.bloom(-k * 0.199, 0.729, 0.331, 0.638, 0.775, violet, near * 0.722);
    sill.bloom(k * 0.311, 0.742, 0.321, 0.525, 0.729, flower, near * 0.64, 2);
  }
}

function gallery(ctx) {
  // Hold back the centre of the gallery for its row of paper lanterns.
  for (const [i, turn] of [
    [1, -1],
    [9, 1],
  ]) {
    const curtain = bed(ctx, 'bellbridge/gallery/' + i, turn);
    if (!curtain) continue;
    for (const k of [-1, 1]) {
      const u = k * 3.706;
      curtain.fringe(u, 0.962, 0.162, 0.983, 1.52, '#567f32', 0.04 * k);
      curtain.fringe(u - k * 0.281, 0.981, 0.199, 0.623, 0.934, '#92a83a', 0.15 * k, 2);
      curtain.bloom(u, 0.852, 0.27, 0.507, 0.411, k > 0 ? cream : pink, -0.332 * k, 2);
      curtain.bloom(u + k * 0.153, 0.628, 0.216, 0.388, 0.423, cream, 0.333 * k, 3);
    }
  }
}

function quay(ctx) {
  // Wallflower and creeping groundsel in the lower masonry joints and
  // between the mooring posts. The central two bays serve the ford steps.
  for (const [i, u, width, length] of [
    [0, 0.097, 1.177, 0.964],
    [1, -1.03, 0.649, 0.653],
    [4, 0.291, 1.06, 1.171],
    [5, -0.418, 0, 0],
  ]) {
    const face = bed(ctx, 'bellbridge/quay/' + i, -1);
    if (!face) continue;
    const h = face.p.h,
      sign = i % 2 === 0 ? 1 : -1;
    if (width) {
      face.fringe(u, h + 0.069, 0.224, width, length, '#527531', 0.096 * sign);
      face.fringe(u - 0.414 * sign, h + 0.047, 0.24, width * 0.77, length * 0.71, '#98ad39', -0.043, i === 4 ? 1 : 2);
      face.bloom(u + 0.198 * sign, h + 0.123, 0.144, 0.742, 0.523, i === 0 ? cornflower : cream, 0.391, i === 4 ? 1 : 2);
    }
    face.seam(u, h + 0.044, 0.121, 1.24, 0.489, cornflower, 0.042);
    face.seam(-u, h - 0.553, 0.079, 0.777, 0.324, cream, -0.23, 2);
    face.seam(-u, h - 1.804, 0.041, 1.62, 0.924, cream, 0.123);
    face.seam(-u + 0.326 * sign, h - 1.866, 0.097, 1.27, 0.877, cornflower, -0.122, 2);
    if (i !== 1) face.bloom(-u, h - 1.593, 0.127, 0.741, 0.515, i === 4 ? cream : cornflower, 0.105, 2);
  }
}

function crossing(ctx) {
  for (const side of [-1, 1]) {
    for (const i of [1, 4, 8]) {
      const stone = bed(ctx, 'road/bridge/market/rail-' + side + '-' + i, side > 0 ? 0 : 2);
      if (!stone) continue;
      const h = stone.p.h + 0.103;
      const u = (i % 2 ? 0.279 : -0.389) * side;
      stone.fringe(u, h, 0.095, i === 8 ? 0.874 : 1.239, i === 8 ? 1.257 : 0.856, '#68872b', 0.083);
      stone.seam(u, h, 0.006, 1.038, 0.31, cream, 0.117, 2);
      stone.fringe(u + 0.387, h, 0.101, 0.725, 0.616, '#89a837', -0.064, 2);
      stone.bloom(u - 0.112, h + 0.054, 0.037, 0.692, 0.392, i % 3 === 1 ? cream : cornflower, 0.313, 2);
    }
  }
}

export function finishGardens(ctx) {
  if (ctx.headless) return;
  for (const lot of ctx.buildings.lots) {
    if (lot.style === 'merchant' || lot.style === 'port') shop(ctx, lot);
  }
  gallery(ctx);
  quay(ctx);
  crossing(ctx);
}
