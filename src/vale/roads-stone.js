import { BufferGeometry, Float32BufferAttribute } from 'three';

// A single chipped limestone face shared by the tower, parapets and field
// walls. Local +Z is the exposed face. The blunt backing sinks into the
// actual masonry. All these pieces are cosmetic children of that masonry.
function cutStone(simple) {
  const edge = [
    [-0.5, -0.377],
    [-0.428, -0.484],
    [0.354, -0.5],
    [0.49, -0.428],
    [0.5, 0.323],
    [0.435, 0.495],
    [-0.356, 0.5],
    [-0.485, 0.422],
  ];
  const verts = [];
  const ring = (z, scale) => edge.map(([x, y], i) => [x * scale, y * scale, z - (i % 3) * (z > 0 ? 0.018 : 0)]);
  const back = ring(-0.5, 1),
    lip = ring(0.162, 1),
    face = ring(0.5, 0.897);
  function join(a, b) {
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      verts.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i]);
    }
  }
  if (simple) join(back, face);
  else {
    join(back, lip);
    join(lip, face);
  }
  for (let i = 1; i < edge.length - 1; i++) {
    verts.push(...back[0], ...back[i + 1], ...back[i], ...face[0], ...face[i], ...face[i + 1]);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return g;
}
const block = cutStone(false),
  simple = cutStone(true);
block.qualityVariants = { low: simple, medium: simple };

const chalk = ['#9f9c91', '#a6a294', '#98988c', '#a4a093', '#9b9687', '#afa897'];
export const coping = ['#cab18d', '#c1aa89', '#d6c29e', '#bba98d', '#ccb695', '#b9a88e'];

export function facing(f, parent, x, y, z, w, h, d, ink, opts) {
  // No second mortar grid over the joints of individually cut stones.
  f.trim(parent, x, y, z, w, h, d, ink, 'limestone', { geometry: block, detail: 2, ...opts });
}

// Two uneven shoulder stones follow the slope of a wall. Rotate the
// dressed faces outward, leaving the square backing on the field side.
export function capstones(f, p, lo, ya, hi, yb, z, h, d, side, phase) {
  const joint = 0.5 + 0.081 * Math.sin(phase * 1.839);
  const slope = Math.atan2(yb - ya, hi - lo);
  const length = Math.hypot(yb - ya, hi - lo);
  for (let i = 0; i < 2; i++) {
    const t = i ? (1 + joint) / 2 : joint / 2;
    const wear = Math.cos(phase * 2.46 + i * 1.23);
    facing(
      f,
      p,
      lo + t * (hi - lo),
      ya + t * (yb - ya) + 0.013 * wear,
      z,
      length * (i ? 1 - joint : joint) - 0.01,
      h + 0.021 * wear,
      d + 0.019 * wear,
      coping[(i * 2 + phase) % coping.length],
      { yaw: side < 0 ? Math.PI : 0, roll: side * (slope + 0.019 * wear) }
    );
  }
}

// Old, staggered blocks turn the chamfered hull of the signal tower into
// individual courses. Keep the joints clear at the ends of each sector.
export function towerMasonry(f, parent, x, z, base, top, width, depth, yaw, j, k) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const rows = Math.max(1, Math.round((top - base) / 0.512));
  const height = (top - base) / rows;
  const mark = j === 5 && k === 2;
  const courseCount = mark ? 1 : rows;
  for (let line = 0; line < courseCount; line++) {
    const phase = j * 11 + k * 2 + line;
    const count = mark || phase % 3 === 1 ? 1 : 2;
    const joint = 0.142 * Math.sin(phase * 2.18);
    const h = mark ? top - base : height;
    for (let i = 0; i < count; i++) {
      const left = i === 0 ? -width / 2 : joint;
      const right = i === count - 1 ? width / 2 : joint;
      const t = (left + right) / 2;
      const variation = Math.sin((phase + i) * 2.37);
      const projection = depth / 2 + 0.021 + 0.012 * variation;
      facing(
        f,
        parent,
        x + c * t + s * projection,
        base + h * (line + 0.5),
        z - s * t + c * projection,
        right - left - 0.009,
        h - 0.011,
        0.103,
        chalk[(phase + i * 3) % chalk.length],
        { yaw, roll: variation * 0.013 }
      );
    }
  }
  if (k === 1 || (k === 2 && j !== 3)) {
    // A course of smaller stones also wraps the sheltered side. Expose
    // a strip of the original wall below the old timber sockets.
    const seat = depth / 2 + 0.027;
    facing(f, parent, x - s * seat, top - 0.243, z - c * seat, width - 0.39, 0.464, 0.112, chalk[(j + k) % chalk.length], {
      yaw: yaw + Math.PI,
      roll: 0.013 * Math.sin(j),
    });
    if (k === 2 && (j === 4 || j === 7)) {
      const u = x - s * seat,
        v = z - c * seat;
      f.trim(parent, u - s * 0.058, top - 0.269, v - c * 0.058, 0.241, 0.216, 0.036, '#544b42', 'plain', { yaw, detail: 2 });
      f.trim(parent, u - s * 0.097, top - 0.276, v - c * 0.097, 0.19, 0.178, 0.086, '#785139', 'wood', {
        yaw,
        roll: 0.044,
        detail: 2,
      });
      f.trim(parent, u - s * 0.144, top - 0.233, v - c * 0.144, 0.162, 0.061, 0.034, '#956b47', 'wood', {
        yaw,
        roll: 0.112,
        detail: 3,
      });
    }
  }
  if (mark) compass(f, parent, x, (top + base) / 2, z, yaw, depth / 2 + 0.088);
}

// A cut compass rose. Opposing light and dark facets make the points look
// recessed. The longest ray faces the roof, the shorter ones the horizon.
function compass(f, parent, x, y, z, yaw, offset) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  f.trim(parent, x + s * (offset - 0.058), y, z + c * (offset - 0.058), 0.758, 0.832, 0.093, '#9f9987', 'limestone', { yaw });
  const place = (u, v, d, w, h, ink, roll) =>
    f.trim(parent, x + c * u + s * (offset + d), y + v, z - s * u + c * (offset + d), w, h, 0.025, ink, 'plain', { yaw, roll });
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4,
      h = i % 2 ? 0.464 : i ? 0.609 : 0.692;
    place(0, 0, i * 0.002, 0.057, h, '#766653', a);
    place(Math.cos(a) * 0.021, Math.sin(a) * 0.021, 0.008 + i * 0.002, 0.029, h * 0.97, '#d3bd92', a);
  }
  place(0, 0, 0.021, 0.145, 0.145, '#857860', Math.PI / 4);
  place(0, 0, 0.031, 0.092, 0.092, '#c4a16a', Math.PI / 4);
}
