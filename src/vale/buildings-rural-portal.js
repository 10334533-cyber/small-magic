// Hollow Inn portals. All offsets are in the lot frame with +Z facing the
// terrace. Each jamb stays on its wall and the two arch heads are independent.
import { PI, drum, hoop, orb } from './buildings-kit.js';
import { fittings, fieldstone, archStone, runner, cutBlock, sprig, lantern, umber, brass, honey } from './buildings-rural-art.js';

const sunstone = [0xd49a61, 0xe6bb7f, 0xc48f58, 0xefbc7c, 0xd1a36b, 0xb48855];
const bankStone = [0x977349, 0xb39865, 0xb78952, 0xaa8152, 0xd5ac75, 0xb59362];
const iron = 0x473429;
const sides = [-1, 1];

// Behind the inn two low returns turn in against the earth. At the porch
// the quoins flare out to meet the rising shoulders at the outer corners.
function cheek(put, ivy, n, f) {
  const back = f < 0;
  for (let i = 0; i < 7; i++) {
    const wave = Math.sin(i * 2.323 + n * 0.66),
      foot = (1 - i / 6) ** 2;
    const x = back ? 2.426 - 0.021 * i + 0.037 * wave : (n < 0 ? 6.946 : 7.064) + 0.039 * wave + 0.061 * foot;
    const z = back ? 6.117 - 0.051 * i : 5.604 + 0.081 * foot;
    put(
      n * x,
      0.172 + i * 0.463,
      f * z,
      back ? 0.712 + 0.083 * wave : 0.678 + 0.047 * wave + 0.184 * foot,
      0.508 + 0.024 * wave,
      back ? 1.742 - 0.121 * i + 0.064 * wave : 0.845 + 0.086 * wave + 0.159 * foot,
      bankStone[(i * 5 + 6 + n) % 6],
      i === 0 ? 'wetstone' : 'plaster',
      {
        geometry: fieldstone,
        yaw: (back ? PI : 0) + n * 0.044 * wave,
        roll: n * 0.047 * wave,
        detail: i === 6 ? 2 : 1,
      },
    );
  }
  if (back) {
    put(n * 2.172, 3.347, -6.246, 0.869, 0.769, 0.983, 0x527331, 'bouquet', {
      geometry: runner,
      yaw: PI,
      roll: n * 0.317,
      detail: 2,
    });
    return;
  }
  // The last stones hold a small cascade where the wet bank meets the
  // drier masonry. It stays with the wall even if the bank is blasted away.
  const lip = n < 0 ? -7.089 : 7.208;
  ivy(lip, 3.166, 5.982, 0.737, n < 0 ? 1.424 : 1.72, n * 0.142, 0x588534);
  ivy(lip - 0.157 * n, 2.262, 6.033, 0.54, n < 0 ? 1.593 : 1.215, -0.135 * n, 0x658b2c, 2);
  put(lip, 1.01 + n * 0.184, 6.089, 0.736, 0.586, 0.724, 0x769c37, 'bouquet', { geometry: runner, roll: n * 0.28, detail: 2 });
}

export function innWall(q, owner, n, f) {
  if (q.ctx.headless) return;
  const { put, ivy } = fittings(q, owner);
  const back = f < 0,
    yaw = back ? PI : 0,
    reveal = back ? 1.616 : 1.135;
  // The inner oak return follows the clear portal. Behind the inn the wall
  // turns farther into the bank, giving a deep, sheltered reveal.
  put(n * 1.589, 1.089, f * (4.951 + reveal / 2), 0.203, 2.207, reveal, 0x593321, 'wood');
  put(n * 1.561, 1.085, f * (4.905 + reveal), 0.122, 2.182, 0.138, 0x75432b, 'moulding', { detail: 2 });
  const joints = [-0.075, 0.447, 0.884, 1.288, 1.792, 2.214];
  for (let j = 0; j < 5; j++) {
    const spread = (4 - j) / 4,
      grain = Math.sin(j * 2.413 + n * f);
    const width = 0.532 + spread * 0.206 + 0.051 * grain;
    const depth = (back ? 1.434 : 0.986) + 0.146 * spread + 0.061 * grain;
    const at = 1.536 + width / 2 - 0.02 * Math.sin(j * 1.482);
    put(
      n * at,
      (joints[j] + joints[j + 1]) / 2,
      f * (5.241 + depth / 2),
      width,
      joints[j + 1] - joints[j] + 0.029,
      depth,
      (j < 2 ? bankStone : sunstone)[(j * 5 + 6 + n * f) % 6],
      j === 0 ? 'wetstone' : 'plaster',
      { geometry: fieldstone, yaw, roll: n * 0.025 * Math.sin(j + f) },
    );
  }
  cheek(put, ivy, n, f);
  if (back) {
    // A shielded lamp on the path side. Keep the other cheek quiet so the
    // open passage reads from the foot of the hill.
    if (n < 0) {
      put(-2.048, 2.681, -6.176, 0.241, 0.591, 1.588, umber);
      put(-2.048, 2.936, -6.991, 0.265, 0.133, 0.625, 0x70442a, 'moulding');
      put(-2.048, 2.834, -7.124, 0.052, 0.211, 0.047, iron, 'metal');
      put(-2.048, 2.936, -7.257, 0.279, 0.156, 0.114, iron, 'metal', { detail: 2 });
      put(-2.048, 2.936, -7.316, 0.078, 0.079, 0.056, brass, 'metal', { geometry: sprig, detail: 2 });
      put(-2.048, 2.872, -7.124, 0.104, 0.059, 0.103, brass, 'metal', { geometry: drum, detail: 2 });
      lantern(q, -2.048, 2.337, -7.124, owner);
    } else {
      ivy(2.227, 3.314, -6.368, 0.613, 1.398, PI, 0x68833a);
      ivy(2.392, 1.406, -6.923, 0.459, 0.831, PI, 0x728d37, 2);
    }
    return;
  }
  // The roof hides part of the cap course. Variable projections catch the
  // shifting light along the edge of the hill without making a straight band.
  for (let i = 0; i < 8; i++) {
    const x = 1.944 + i * 0.682,
      rock = Math.cos(i * 1.71 + n);
    put(
      n * x,
      3.715 + 0.063 * Math.cos(i * 0.74 + n),
      5.679,
      0.737,
      0.404 + 0.061 * Math.sin(i * 4.7),
      0.653 + 0.076 * rock,
      sunstone[(i + 5 + n) % 6],
      'plaster',
      { geometry: fieldstone, roll: 0.048 * rock },
    );
  }
  for (let i = 0; i < 6; i++) {
    const x = 2.513 + i * 0.856;
    put(n * x, 0.153 + 0.056 * Math.sin(x), 5.534, 0.926, 0.441, 0.421, bankStone[(i + 7 - n) % 6], 'wetstone', {
      geometry: fieldstone,
      roll: n * 0.056 * Math.sin(x * 2.73),
      detail: i % 2 ? 2 : 1,
    });
  }
  // Deep-set returns around the outer ends of the walls. Leave the round
  // casements and their planters unobstructed.
  const lip = n < 0 ? -6.764 : 6.484;
  ivy(lip, 3.948, 5.98, 1.154, 1.246, 0, 0x638536);
  ivy(lip - n * 0.402, 3.902, 5.996, 0.627, 0.821, 0, 0x7c9a37, 2);
  if (n > 0) ivy(2.824, 3.741, 5.944, 0.819, 1.324, 0, 0x537328, 2);
}

export function innArch(q, owner, f) {
  if (q.ctx.headless) return;
  const { put, ivy } = fittings(q, owner);
  const back = f < 0,
    yaw = back ? PI : 0;
  const depth = back ? 1.475 : 1.033;
  // Staves converge on the inner oak hoop. The second ring bears against
  // the dressed stone and is dark enough to show the depth of every joint.
  const staves = (rx, ry, t, start, end, color, mat, detail = 1) => {
    let x = rx,
      y = 2.18;
    for (let j = 1; j <= 13; j++) {
      const u = (PI * j) / 13,
        x1 = rx * Math.cos(u),
        y1 = 2.18 + ry * Math.sin(u);
      put((x + x1) / 2, (y + y1) / 2, (f * (start + end)) / 2, Math.hypot(x1 - x, y1 - y) + 0.035, t, end - start, color, mat, {
        roll: Math.atan2(y1 - y, x1 - x),
        detail,
      });
      x = x1;
      y = y1;
    }
  };
  staves(1.556, 1.377, 0.187, 4.891, 5.102 + depth, 0x5c331e, 'wood');
  staves(1.793, 1.601, 0.553, 5.256, 5.092 + depth, 0x785037, 'wood');
  staves(1.546, 1.357, 0.183, 5.036 + depth, 5.165 + depth, 0x864922, 'moulding', 2);
  for (const n of sides) {
    put(n * 1.383, 2.957, f * 4.959, 0.107, 0.924, 0.121, 0x6d3d25, 'wood', { roll: n * 0.909 });
    put(n * 1.72, 2.659, f * 4.989, 0.299, 0.267, 0.306, 0x5b2f1c, 'wood', { geometry: cutBlock });
  }
  for (let j = 0; j < 11; j++) {
    const u = ((j + 0.5) * PI) / 11,
      c = Math.cos(u),
      s = Math.sin(u),
      key = j === 5;
    const length = 2 * (Math.hypot(1.794 * s, 1.587 * c) + 0.322) * Math.tan(PI / 22);
    const d = depth + 0.064 * Math.sin(j * 1.77 + f * 1.31) + (key ? 0.104 : 0);
    put(
      1.794 * c,
      2.18 + 1.587 * s + (key ? 0.039 : 0),
      f * (5.266 + d / 2),
      length * 1.009,
      key ? 0.607 : 0.56 + 0.044 * Math.sin(j * 3.439),
      d,
      key ? 0xf4cc91 : sunstone[(j * 5 + 7 * f + 12) % 6],
      'plaster',
      { geometry: archStone, roll: f * (u - PI / 2 + 0.012 * Math.sin(j)), yaw },
    );
  }
  if (!back) {
    // Warm light just inside the opening, well above the crossing camera.
    put(0, 3.414, 4.83, 0.109, 0.24, 0.215, iron, 'metal');
    lantern(q, 0, 2.932, 4.83, owner);
  }
  // The arch face belongs to the lintel. A breach clears its trailing
  // tendrils as well, independently from both shoulders of turf.
  for (const n of sides) {
    const x = n * (back ? 1.418 : 1.499),
      z = f * (5.196 + depth);
    const high = back ? 3.918 : 3.974;
    put(x, high - 0.143, z, 1.074, 0.61, 0.645, 0x63982d, 'bouquet', { geometry: runner, yaw, roll: n * 0.196 });
    ivy(x - n * 0.139, high, z + f * 0.055, 0.616, n === 1 ? 0.966 : 0.762, yaw, 0x68872d, 2);
  }
}

// The open green leaf has two visible faces. All the mortises, strap heads
// and knockers follow the exact pose and support of the original drum.
export function knocker(q, parent, c, s) {
  if (q.ctx.headless) return;
  const { put } = fittings(q, parent);
  const yaw = -Math.atan2(s, c);
  const metal = (u, y, depth, w, h, d, color, geometry, detail = 1, opts = {}) =>
    put(2.37 + c * u - s * depth, y, 7.14 + s * u + c * depth, w, h, d, color, 'metal', { geometry, yaw, detail, ...opts });
  const medal = (u, y, depth, w, h, d, color, detail) => metal(u, y, depth, w, d, h, color, drum, detail, { pitch: PI / 2 });
  // A rolled rim and a heavy ring falling onto a separate strike plate.
  medal(0.632, 1.83, 0.124, 0.348, 0.428, 0.071, 0x664128);
  medal(0.632, 1.84, 0.153, 0.303, 0.381, 0.06, 0xb57c31);
  metal(0.632, 1.83, 0.219, 0.169, 0.164, 0.187, honey, orb);
  metal(0.632, 1.622, 0.267, 0.498, 0.538, 0.1, 0xf6bd55, hoop);
  medal(0.632, 1.389, 0.141, 0.137, 0.131, 0.089, 0xa4652f, 2);
  metal(0.632, 1.393, 0.229, 0.132, 0.119, 0.149, brass, orb, 2);
  metal(0.632, 1.371, 0.272, 0.14, 0.072, 0.12, honey, drum, 2, { roll: PI / 2 });
  for (const n of sides) metal(0.632 + n * 0.104, 1.83, 0.18, 0.042, 0.041, 0.051, 0x755237, sprig, 3);
  for (const y of [1.03, 2.48]) {
    for (const u of [-0.605, -0.11, 0.385]) metal(u, y, 0.207, 0.107, 0.107, 0.066, 0x9d8770, sprig, u === -0.11 ? 1 : 2);
    metal(1.096, y, 0.189, 0.246, 0.246, 0.082, 0x57402f, undefined, 1, { roll: PI / 4 });
    metal(1.109, y, 0.233, 0.109, 0.112, 0.076, 0xc29c67, sprig);
    put(1.811, y, 6.073, 0.226, 0.248, 0.433, 0x553124, 'metal');
    put(1.723, y, 6.162, 0.152, 0.364, 0.153, 0xa96f38, 'metal', { geometry: drum });
    // Bolts and twin acorn caps read from either side of the hinge.
    for (const n of sides) put(1.723, y + n * 0.167, 6.162, 0.188, 0.078, 0.19, brass, 'metal', { geometry: drum, detail: 2 });
    put(2.37 + s * 0.153, y, 7.14 - c * 0.153, 2.713, 0.168, 0.097, 0x724132, 'wood', { yaw });
    for (const u of [-1.132, 0.021, 1.132]) metal(u, y, -0.207, 0.122, 0.117, 0.07, 0x9a7546, sprig, 2);
  }
  // A pull on the outside of the swung leaf faces the meadow.
  medal(0.681, 1.831, -0.12, 0.226, 0.322, 0.094, 0x78502f, 2);
  metal(0.681, 1.849, -0.19, 0.149, 0.151, 0.173, brass, orb, 2);
  metal(0.681, 1.737, -0.217, 0.289, 0.302, 0.081, 0xd5953a, hoop, 2);
}
