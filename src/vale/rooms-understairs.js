// Flat fittings on the stair wall. Each section stops at the edge of its
// own solid panel, even when it shares a rail profile with the next section.
// Heights leave the actual stair soffit clear, down to the shortest tread.
import { cap, drum } from './buildings-kit.js';

const walnut = 0x5c3427,
  oak = 0x935034,
  maple = 0xd59551,
  leather = 0x944e31;
const flax = 0xffdfa5,
  cream = 0xf5cb86,
  brass = 0xc6853f,
  iron = 0x3e3436;
const lake = 0x356361,
  wine = 0x843f39,
  indigo = 0x354562,
  moss = 0x687345;
const ends = [-1, 1],
  turn = Math.PI / 2;

// Measure along Z on both mirrored plans. Positive inset is into the room.
// Nothing projects farther than the 75.5 mm baseboard already on this wall.
function bay(a, end) {
  const k = a.stairSide,
    id = a.id + '/side-0-' + k + '-' + end;
  return (z, y, inset, w, h, d, color, mat = 'wood', detail = 2, angle = 0, geometry) => {
    const x = k * (a.halfW - a.wall - inset);
    const opts = { trim: true, detail, yaw: -k * turn, roll: k * angle, geometry };
    if (geometry === drum || mat === 'coverlet' || mat === 'ticking' || mat === 'patchwork') {
      // The paddle's face and the woven patterns lie in their local X/Z plane.
      opts.pitch = turn;
      a.trim(id, x, y, z, w, d, h, color, mat, opts);
    } else a.trim(id, x, y, z, w, h, d, color, mat, opts);
  };
}

function dado(f, z, width, stone, color) {
  const bottom = stone ? 0.396 : 0.144;
  // Keep the two broad panels on Low. Mount rails and their tools together
  // on Medium so there are no empty pegs or blank boards at a distance.
  f(z, (0.639 + bottom) / 2, 0.018, width, 0.639 - bottom, 0.044, color, 'panel', 1);
  f(z, 0.655, 0.031, width + 0.01, 0.083, 0.069, walnut, 'moulding');
  for (const s of ends)
    f(z + s * (width / 2 - 0.051), (0.613 + bottom) / 2, 0.044, 0.074, 0.613 - bottom, 0.027, walnut, 'wood', 3);
}

function pin(f, z, y, color = brass) {
  f(z, y, 0.05, 0.041, 0.041, 0.039, color, 'metal', 3, 0.785);
}

// One pinned docket on the shorter central panel. It never bridges the seam.
function docket(f, color) {
  f(-0.434, 1.079, 0.019, 0.636, 0.73, 0.042, color, 'moulding', 1);
  f(-0.422, 1.072, 0.044, 0.488, 0.555, 0.014, flax, 'vellum', 1, 0.061);
  pin(f, -0.435, 1.32);
  f(-0.281, 0.895, 0.055, 0.076, 0.076, 0.012, wine, 'cloth', 3, 0.785);
}

function peels(f, oakTone) {
  f(-1.776, 1.858, 0.017, 1.481, 0.128, 0.041, oakTone, 'moulding');
  for (const [z, height, span, shade] of [
    [-2.23, 1.142, 0.371, maple],
    [-1.745, 1.234, 0.429, cream],
    [-1.296, 1.118, 0.238, 0xbb7950],
  ]) {
    f(z, (1.926 + height) / 2, 0.041, 0.074, 1.926 - height, 0.039, shade);
    f(z, height, 0.049, span, span * 1.2, 0.042, shade, 'wood', 2, 0, drum);
    pin(f, z, 1.858, iron);
    f(z, height + 0.274, 0.061, 0.09, 0.037, 0.01, walnut, 'metal', 3);
  }
}

// Cutting apron hung by a loop beside a notched wooden ruler.
function apron(f, color, thread) {
  f(-1.779, 1.89, 0.018, 1.472, 0.102, 0.046, walnut, 'moulding');
  for (const s of ends) f(-1.976 + s * 0.09, 1.762, 0.041, 0.036, 0.326, 0.018, thread, 'cloth', 2, s * 0.636);
  f(-1.976, 1.475, 0.029, 0.481, 0.361, 0.041, color, 'ticking');
  f(-1.976, 1.097, 0.033, 0.726, 0.562, 0.04, color, color === leather ? 'cloth' : 'coverlet');
  f(-1.976, 1.382, 0.056, 0.771, 0.068, 0.019, thread, 'cloth');
  f(-1.976, 1.096, 0.057, 0.351, 0.176, 0.019, thread, 'patchwork');
  f(-1.976, 1.155, 0.069, 0.36, 0.024, 0.007, flax, 'cloth', 3);
  pin(f, -1.976, 1.883);
  f(-1.303, 1.426, 0.043, 0.166, 1.041, 0.036, maple);
  pin(f, -1.303, 1.883, iron);
  for (let i = 0; i < 7; i++) f(-1.348, 1.033 + i * 0.117, 0.063, i % 2 ? 0.043 : 0.075, 0.018, 0.011, walnut, 'plain', 3);
}

// Tabs identify the dispatches tucked into these shallow wall pockets.
function papers(f, color, redSeal) {
  f(-1.769, 1.33, 0.015, 1.436, 1.112, 0.036, walnut, 'panel');
  for (const s of ends) f(-1.769, 1.33 + s * 0.532, 0.038, 1.497, 0.075, 0.047, oak, 'moulding');
  for (let i = -1; i <= 1; i++) {
    const z = -1.769 + i * 0.449,
      y = 1.364 + i * 0.049;
    f(z, y + 0.045, 0.038, 0.355 + i * 0.009, 0.65 + i * 0.026, 0.02, i === 0 ? cream : flax, 'vellum', 2, -i * 0.051);
    f(z, y - 0.177, 0.052, 0.397, 0.296, 0.014, color, 'wood');
    f(z, y - 0.08, 0.061, 0.198, 0.059, 0.011, cream, 'vellum', 3);
    pin(f, z, y + 0.307, redSeal ? wine : brass);
  }
}

// A shipwright's elevation in chalk, including the mast and two stays.
function sailPlan(f, shade) {
  f(-1.772, 1.38, 0.017, 1.445, 0.976, 0.041, shade, 'plain');
  for (const s of ends) f(-1.772, 1.38 + s * 0.493, 0.035, 1.516, 0.064, 0.049, oak, 'moulding');
  function stroke(x, y, end, h, width = 0.025, d = 2) {
    f((x + end) / 2, (y + h) / 2, 0.043, Math.hypot(end - x, h - y), width, 0.016, flax, 'plain', d, Math.atan2(h - y, end - x));
  }
  stroke(-2.347, 1.264, -1.221, 1.264);
  stroke(-2.347, 1.264, -2.177, 1.068);
  stroke(-2.177, 1.068, -1.414, 1.068);
  stroke(-1.414, 1.068, -1.221, 1.264);
  stroke(-1.863, 1.264, -1.863, 1.763, 0.033);
  stroke(-2.267, 1.266, -1.865, 1.694);
  stroke(-1.864, 1.734, -1.331, 1.271);
  stroke(-1.862, 1.74, -1.695, 1.74, 0.056, 3);
  for (const end of [-2.172, -1.411]) stroke(end, 0.984, end, 1.033, 0.022, 3);
  stroke(-2.228, 1.009, -1.352, 1.009, 0.015, 3);
}

function sprigs(f, shade) {
  f(-1.769, 1.813, 0.021, 1.483, 0.121, 0.046, oak, 'moulding');
  for (let i = -1; i <= 1; i++) {
    const z = -1.769 + i * 0.458,
      y = 1.126 + i * 0.085;
    f(z, (y + 1.861) / 2, 0.039, 0.026, 1.861 - y, 0.018, walnut);
    for (const s of ends) {
      f(z + s * 0.064, y + 0.056, 0.039, 0.154, 0.391, 0.043, i === 0 ? 0x5a9163 : moss, 'grass', 2, s * 0.38, cap);
    }
    f(z, y - 0.044, 0.058, 0.136, 0.414, 0.032, shade, 'grass', 3, Math.PI + i * 0.136, cap);
    f(z, y + 0.178, 0.051, 0.164, 0.043, 0.042, flax, 'cloth');
  }
}

export function dressUnderstairs(a) {
  if (!a.tall) return;
  const back = bay(a, '-1'),
    middle = bay(a, 'sill');
  const timber = a.style === 'merchant' ? oak : a.style === 'port' ? 0x664235 : 0x825839;
  // Two independently destructible panels meet at the 1.86 m centre bay.
  const rear = a.halfD - a.wall,
    seam = 1.86 / 2;
  dado(back, -(rear + seam) / 2, rear - seam - 0.018, a.style === 'merchant', timber);
  dado(middle, 0, 2 * seam - 0.018, a.style === 'merchant', timber);
  const name = a.id.slice(a.id.lastIndexOf('/') + 1);
  switch (name) {
    case 'baker':
      peels(back, walnut);
      docket(middle, oak);
      break;
    case 'inn':
      peels(back, oak);
      break;
    case 'tailor':
      apron(back, indigo, leather);
      break;
    case 'leather':
      apron(back, leather, walnut);
      break;
    case 'dyer':
      apron(back, lake, brass);
      docket(middle, walnut);
      break;
    case 'books':
    case 'rectory':
      papers(back, wine, true);
      break;
    case 'scholars':
      papers(back, indigo, false);
      docket(middle, walnut);
      break;
    case 'eastgate':
    case 'importer':
      papers(back, lake, true);
      break;
    case 'rigger':
    case 'ferryman':
      sailPlan(back, indigo);
      break;
    case 'shipwright':
      sailPlan(back, lake);
      docket(middle, walnut);
      break;
    case 'spice':
    case 'spicer':
      sprigs(back, 0xed5833);
      break;
    case 'canary':
    case 'fellows':
      sprigs(back, 0xc081a9);
      break;
    case 'grocer':
      sprigs(back, 0xe6b149);
      break;
    case 'candle':
    case 'fishmonger':
      docket(middle, walnut);
      break;
    // Tallow, the weaver and the ropewalk keep just the timber panelling.
  }
}
