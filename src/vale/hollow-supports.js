// One destructible cheek and return per side of the Hollow Inn. The physical
// hull and the planted surface both use these planes in local metres.
// Each plane bounds a*x + b*y + c*z <= d, with +x pointing outwards.
export const bankBase = -3.55;
const crown = 4.69;
function profile(side, rear) {
  const west = side < 0;
  const x0 = rear ? 2.34 : 7.22, x1 = west ? 24 : 22;
  const z0 = -22, z1 = rear ? -5.37 : 10.6;
  const faces = [
    [-1, 0, 0, -x0], [1, 0, 0, x1], [0, 0, -1, -z0], [0, 0, 1, z1],
    [0, 1, 0, crown], [0, -1, 0, -bankBase],
  ];
  // The chimney side runs out into a long spur across the field. On
  // the other side the ridge turns north, leaving the road junction open.
  const cx = west ? 6.16 : 5.45, cz = west ? -4.68 : -5.9;
  const rx = west ? 13.65 : 11.22, rz = west ? 11.05 : 10.43;
  function tangent(a, b, level, grade, join = 0) {
    faces.push([a * grade + join, 1, b * grade + join,
      level + (a * cx + b * cz) * grade + join * 2.02]);
  }
  for (let i = 0; i <= 6; i++) {
    const angle = i * Math.PI / 12;
    const a = Math.cos(angle) / rx, b = -Math.sin(angle) / rz;
    tangent(a, b, 4.76, .61);
    tangent(a, b, 5.18, 2.62);
    tangent(a, b, 5.85, 4.77);
    tangent(a, b, 6.77, 6.56);
  }
  // Bury each hidden edge under the adjacent bank. This avoids a
  // vertical lip catching the player's capsule along the diagonal.
  const m = rear ? .95 : -.95;
  const a = Math.SQRT1_2 / rx, b = -Math.SQRT1_2 / rz;
  tangent(a, b, 4.76, 0, m);
  tangent(a, b, 5.94, 4.77, m);
  tangent(a, b, 6.86, 6.56, m);
  if (rear) {
    faces.push([1, 0, 1, 2.92], [-1.82, 1, -.55, 2.99 - 1.82 * x0 + .55 * 6.42]);
  } else {
    // Roll in around the arch and picnic terrace, ending just before
    // each road. The left verge follows the bend towards Bellbridge.
    faces.push([-1, 0, -1, -1.13], [-1, 0, .29, .29 * 5.2 - x0],
               [-.53, 1, .79, 4.63 - .53 * 8.24 + .79 * 5.71],
               [-1.17, 1, 1.43, 4.87 - 1.17 * 8.24 + 1.43 * 5.71],
               [-2.05, 1, 1.91, 4.81 - 2.05 * 8.24 + 1.91 * 5.71],
               west ? [.62, 1, 1, 15.81] : [.156, 1, 1.3, 1.3 * 10.59]);
    for (let i = 1; i <= 5; i++) {
      const angle = i * Math.PI / 10;
      const a = Math.cos(angle) / (west ? 12.8 : 9.9), b = Math.sin(angle) / 5.45;
      const r = a * 8.38 + b * 5.13;
      faces.push([1.54 * a, 1, 1.54 * b, 4.62 + 1.54 * r],
                 [4.90 * a, 1, 4.90 * b, 5.04 + 4.90 * r]);
    }
  }
  return { x0, x1, z0, z1, faces };
}
const west = [profile(-1, false), profile(-1, true)];
const east = [profile(1, false), profile(1, true)];

// Relative to the taproom floor. Null means that this solid has no
// footprint here, even when another one covers the same patch of turf.
export function bankHeight(x, z, side, rear = false) {
  const { faces } = (side < 0 ? west : east)[rear ? 1 : 0];
  let h = crown;
  x *= side;
  for (let i = 0; i < faces.length; i++) {
    const p = faces[i];
    const bound = p[3] - p[0] * x - p[2] * z;
    if (p[1] === 1) h = Math.min(h, bound);
    else if (!p[1] && bound < -1e-8) return null;
  }
  return h < bankBase ? null : h;
}

export function addHollowBanks(q, side) {
  function add({ x0, x1, z0, z1, faces }, color) {
    const w = x1 - x0, h = crown - bankBase, d = z1 - z0;
    const x = x0 + w / 2, y = bankBase + h / 2, z = z0 + d / 2;
    // Structure hulls are unit-box planes. The normal transform in the
    // shared collision model restores their world scale and rotation.
    const hull = [];
    for (const [a, b, c, k] of faces)
      hull.push(side * a * w, b * h, c * d, k - a * x - b * y - c * z);
    return q.add(side * x, y, z, w, h, d, color, 'grass', 'wall', { hull, render: false });
  }
  const [cheek, back] = side < 0 ? west : east;
  return { wing: add(cheek, 0x749d36), bank: add(back, 0x71913b) };
}
