// Clipped greenery stays close to the solid feet of the old towers. A
// damaged buttress takes its ivy and planter with it, never the path beyond.
import * as T from 'three';
import { bouquet, trailIvy } from './architecture-ivy.js';
import { trim } from './buildings-kit.js';

function cypress(rings, steps) {
  const g = new T.SphereGeometry(0.5, rings, steps).toNonIndexed(),
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      t = v.getY(i) + 0.5;
    const ripple = 0.055 * Math.cos(x * 31 + z * 21 + t * 28);
    const width = 1.21 - 0.833 * t + ripple;
    v.setXYZ(i, x * width, Math.pow(t, 1.48) - 0.5, z * width);
  }
  g.computeVertexNormals();
  return g;
}
const clipped = cypress(12, 9);
clipped.qualityVariants = { low: cypress(8, 5), medium: cypress(9, 7) };

export function ivy(q, parent, x, y, z, w, h, yaw = 0, color = 0x688943) {
  if (q.ctx.headless) return;
  trailIvy(
    (id, ...args) => {
      const opt = args.pop();
      q.add(...args, 'trim', trim(id, { ...opt, detail: 2 }));
    },
    parent,
    x,
    y,
    z,
    w,
    h,
    yaw,
    color,
  );
}

export function topiary(q, id, x, z, f, height = 3.25) {
  if (q.ctx.headless) return;
  const { add } = q;
  const host = trim(id),
    fine = trim(id, { detail: 2 });
  const yaw = f === 1 ? 0 : Math.PI;
  // Narrow limestone bed with boxwood under the cypress.
  add(x, 0.17, z, 1.45, 0.392, 1.178, 0xbca278, 'stone', 'trim', host);
  add(x, 0.342, z, 1.56, 0.15, 1.26, 0xead3a2, 'stone', 'trim', host);
  add(x, 0.594, z, 1.358, 0.367, 1.084, 0x527531, 'grass', 'trim', host);
  add(
    x,
    height * 0.5 + 0.52,
    z,
    1.49,
    height,
    1.245,
    0x618b2e,
    'grass',
    'trim',
    trim(id, { geometry: clipped, trim: true }),
  );
  for (const sign of [-1, 1]) {
    add(x + sign * 0.39, 0.723, z + 0.247 * f, 0.678, 0.372, 0.664, 0x709f3e, 'grass', 'trim', {
      ...fine,
      geometry: clipped,
    });
    add(x + sign * 0.357, 0.835, z + 0.491 * f, 0.687, 0.39, 0.27, sign > 0 ? 0xe5e1db : 0x9072d4, 'bouquet', 'trim', {
      ...fine,
      geometry: bouquet,
      yaw,
    });
  }
  ivy(q, id, x - 0.219, 0.694, z + 0.674 * f, 0.692, 0.459, yaw, 0x698f32);
}
