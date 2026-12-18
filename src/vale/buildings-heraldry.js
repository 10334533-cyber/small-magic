// The same star is cut into stone, hammered in brass and stitched into the
// School's hangings. Folded facets catch sunlight from a single shared mesh.
import * as T from 'three';
import { PI, TAU, drum, gold, oak, trim, wedge } from './buildings-kit.js';

export const compassQuarter = (() => {
  const geo = new T.BufferGeometry(),
    positions = [];
  function point(i) {
    const a = (i * TAU) / 16,
      r = i % 2 ? 0.124 : i % 4 ? 0.368 : 0.5;
    return [Math.sin(a) * r, Math.cos(a) * r, -0.5];
  }
  for (let i = 0; i < 4; i++) positions.push(0, 0, 0.5, ...point(i + 1), ...point(i));
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
})();

// Use a single quarter pattern in the reading room, on brass and underfoot.
// The same vertex buffer can also separate the mosaic after a crater.
export function star(q, parent, x, y, z, w, h, d, color, mat, yaw) {
  if (q.ctx.headless) return;
  for (let n = 0; n < 4; n++) {
    q.add(
      x,
      y,
      z,
      n % 2 ? h : w,
      n % 2 ? w : h,
      d,
      color,
      mat,
      'trim',
      trim(parent, { geometry: compassQuarter, trim: true, light: false, yaw, roll: (n * PI) / 2 }),
    );
  }
}

// Positive local Z is the front of the lot. The inward-facing standards
// on the other side of these walls keep the original indoor mounts.
export function standard(q, parent, x, top, z, w, h, f, cloth, harbour = false) {
  if (q.ctx.headless) return;
  if (harbour || f * z > 0) return hangingStandard(q, parent, x, top, z, w, h, f, cloth, harbour);
  const { add, beam } = q,
    k = 0.045 * w,
    drape = w * 0.6;
  const frame = trim(parent, { trim: true }),
    yaw = f < 0 ? PI : 0;
  const stitch = 0xedb854;
  const y = top - h + drape;
  add(x, top, z, w * 1.28, 0.096, 0.107, oak, 'wood', 'trim', frame);
  for (const sign of [-1, 1])
    add(x + sign * w * 0.6, top, z, 0.105, 0.143, 0.15, gold, 'metal', 'trim', trim(parent, { detail: 2 }));
  add(x, (top + y) / 2, z, w, h - drape, 0.071, cloth, 'cloth', 'trim', frame);
  add(
    x,
    y - drape * 0.5,
    z,
    w,
    drape,
    0.071,
    cloth,
    'cloth',
    'trim',
    trim(parent, { geometry: wedge, roll: PI, trim: true }),
  );
  for (const sign of [-1, 1]) {
    const xx = x + sign * w * 0.426,
      zz = z + f * 0.044;
    add(xx, (top + y) / 2, zz, k, h - drape, 0.023, stitch, 'cloth', 'trim', frame);
    beam([xx, y + 0.02, zz], [x, y - drape * 0.85, zz], k, stitch, 'cloth', 'trim', frame);
  }
  const mid = top - h * 0.47,
    zz = z + 0.061 * f;
  star(q, parent, x, mid, zz, w * 0.78, w * 0.94, 0.038, stitch, 'metal', yaw);
}

// The mount seats on the dressed stone, below the projecting corbels at
// customs. Leave the point of the hanging at its original height.
function hangingStandard(q, parent, x, top, z, w, h, f, cloth, harbour) {
  const walk = q.l.id.startsWith('academy/walk-'),
    library = q.l.id === 'academy/library',
    rod = top - (harbour ? 0.31 : library ? 0.095 : 0),
    reach = harbour ? 0.31 : walk ? 0.105 : library ? 0.115 : 0.155,
    pole = z + (walk ? f * 0.056 : 0),
    tip = top - h,
    head = rod - 0.093,
    thread = harbour ? 0xffdc86 : 0xf0bf63;
  // Local distances in front of the pole. Every piece shares its original
  // damage owner, and uses an existing trim batch rather than a new mesh.
  function piece(u, y, depth, width, height, thickness, color, mat, opts) {
    q.add(x + u, y, pole + f * depth, width, height, thickness, color, mat, 'trim', trim(parent, { trim: true, ...opts }));
  }
  piece(0, rod, 0, 1.27 * w, 0.086, 0.086, oak, 'wood');
  for (const s of [-1, 1]) {
    const hook = s * w * (walk ? 0.242 : 0.55);
    piece(hook, rod - 0.059, (0.05 - reach) / 2, 0.078, 0.05, reach + 0.09, gold, 'metal');
    piece(hook, rod - 0.007, 0.052, 0.079, 0.12, 0.035, gold, 'metal');
    piece(hook, rod - 0.044, -reach, 0.155, 0.218, 0.048, 0x956032, 'metal', { detail: 2 });
    piece(s * 0.622 * w, rod, 0, 0.101, 0.11, 0.11, gold, 'metal', { pitch: PI / 4 });
  }
  for (const i of [-1, 0, 1]) piece(i * 0.392 * w, rod - 0.043, 0.009, 0.118 * w, 0.19, 0.113, cloth, 'cloth');

  // Keep the crest taut. Pitch the point, rather than rolling it upside
  // down, so its X grain and Y origin meet the field at the cut.
  const a = 0.39 * w,
    end = tip + a,
    field = 0.013;
  piece(0, (head + end) / 2, field, 2 * a, head - end, 0.014, cloth, 'cloth');
  piece(0, tip + a / 2, field, 2 * a, a, 0.014, cloth, 'cloth', { geometry: wedge, pitch: PI });

  // Each selvage folds forward and back. A small right triangle finishes
  // each strip at 45 degrees, following the hem even when seen edge-on.
  const shade = new T.Color(cloth).multiplyScalar(0.64),
    ridge = new T.Color(cloth).multiplyScalar(1.13),
    b = 0.346 * w,
    braid = 0.032 * w,
    join = tip + 0.082 * w + b;
  for (const s of [-1, 1]) {
    let r = a, depth = field, lower = end;
    for (const [radius, offset, tone] of [[0.444 * w, field + 0.044 * w, shade], [0.5 * w, 0.007, ridge]]) {
      const u = radius - r,
        v = offset - depth,
        length = Math.hypot(u, v),
        yaw = Math.atan2(-s * f * v, u),
        y = lower + length;
      piece(s * (r + u / 2), (head + y) / 2, depth + v / 2, length, head - y, 0.014, tone, 'plain', { yaw });
      piece(s * (r + u / 4), y - length / 4, depth + v / 4, length * Math.SQRT2, length / Math.SQRT2, 0.014,
        tone, 'plain', { yaw, roll: s * PI / 4, geometry: wedge });
      r = radius;
      depth = offset;
      lower = y;
    }
    const edge = head - 0.09;
    piece(s * b, (edge + join) / 2, field + 0.011, braid, edge - join + 0.014, 0.012, thread, 'plain');
    piece(s * b / 2, join - b / 2, field + 0.012, b * Math.SQRT2 + 0.016, braid, 0.012, thread, 'plain',
      { roll: s * PI / 4 });
  }
  piece(0, head - 0.09, field + 0.012, 2 * b + braid, braid, 0.012, thread, 'plain');
  const mid = rod - (rod - tip) * 0.47;
  if (!harbour) {
    star(q, parent, x, mid, pole + f * (field + 0.016), w * 0.608, w * 0.823, 0.026, thread, 'metal', f < 0 ? PI : 0);
    return;
  }

  // The anchor's eye and flukes are appliqué, with shallow overlapping
  // edges. A wide ring keeps the eye legible from the harbour approach.
  const size = w * 0.817,
    stock = size * 0.066,
    face = field + 0.012,
    round = { geometry: drum, pitch: PI / 2 };
  piece(0, mid - size * 0.12, face, stock, size * 0.7, 0.014, thread, 'plain');
  piece(0, mid + size * 0.12, face + 0.001, size * 0.47, stock, 0.014, thread, 'plain');
  piece(0, mid + size * 0.33, face + 0.001, size * 0.277, 0.014, size * 0.277, thread, 'plain', round);
  piece(0, mid + size * 0.33, face + 0.009, size * 0.153, 0.009, size * 0.153, cloth, 'plain', round);
  for (const s of [-1, 1]) {
    piece(s * size * 0.095, mid - size * 0.43, face + 0.001, size * 0.228, stock, 0.014, thread, 'plain', { roll: s * 0.4 });
    piece(s * size * 0.245, mid - size * 0.285, face, size * 0.26, stock, 0.014, thread, 'plain', { roll: s * 1.09 });
    piece(s * size * 0.3, mid - size * 0.18, face + 0.001, size * 0.157, size * 0.18, 0.014, thread, 'plain',
      { geometry: wedge, roll: -s * 0.4 });
  }
}
