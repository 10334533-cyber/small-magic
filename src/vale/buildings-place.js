import * as T from 'three';
import { arch, kit, oak, PI, trim, wood } from './buildings-kit.js';

// A walk or courtyard keeps the same logical scale as neighbouring buildings.
// The paths alter the soil mask, never the geometry that resolves movement.
export function place(ctx, footprints, id, x, z, yaw = 0, y = ctx.world.ground(x, z)) {
  const q = kit(ctx, { id, x, y, z, yaw, stairs: [] });
  q.reserve = (cx, cz, w, d, angle = 0) => {
    const p = q.point(cx, 0, cz),
      c = Math.abs(Math.cos(yaw + angle)),
      s = Math.abs(Math.sin(yaw + angle));
    footprints.push({ x: p.x, z: p.z, hx: (c * w + s * d) / 2, hz: (s * w + c * d) / 2 });
  };
  const defaultSurface = /^(academy|bellbridge|saltwind)\//.test(id) ? 'stone' : 'earth';
  q.pave = (cx, cz, w, d, angle = 0, blend = 0.85, surface = defaultSurface) => {
    const p = q.point(cx, 0, cz);
    ctx.world.pavePath?.({ x: p.x, z: p.z, w, d, yaw: yaw + angle, blend, surface });
  };
  return q;
}

export function walk(ctx, footprints, name, a, b, width = 2.6) {
  const x = (a[0] + b[0]) / 2,
    z = (a[1] + b[1]) / 2,
    dx = b[0] - a[0],
    dz = b[1] - a[1];
  const q = place(ctx, footprints, name, x, z, Math.atan2(dx, dz));
  const length = Math.hypot(dx, dz);
  q.pave(0, 0, width, length);
  q.reserve(0, 0, width, length);
  return q;
}

// Curved stonework fills the gap between arch mouldings and a straight lintel.
// The clear opening for a player or mount is the area beneath the arch spring.
const spandrel = (() => {
  const shape = new T.Shape();
  shape.moveTo(-0.5, 0.5);
  shape.lineTo(0.5, 0.5);
  for (let j = 0; j <= 20; j++) shape.lineTo(0.5 * Math.cos((PI * j) / 20), -0.5 + 0.996 * Math.sin((PI * j) / 20));
  shape.closePath();
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();
export function vault(q, x, y, z, span, rise, depth, color, parent) {
  return q.add(x, y + 0.5 * rise, z, span, rise, depth, color, 'stone', 'trim', trim(parent, { geometry: spandrel }));
}

export function fence(q, x, z, w, yaw = 0, high = 1.3, color = oak) {
  const { add, floor, beam } = q,
    n = Math.max(1, Math.ceil(w / 3.33)),
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  let prev;
  for (let i = 0; i <= n; i++) {
    const t = (i / n - 0.5) * w,
      px = x + t * c,
      pz = z - t * s,
      py = floor(px, pz);
    add(px, py + high * 0.5 - 0.16, pz, 0.19, high + 0.32, 0.19, color, 'wood', 'pillar', { yaw });
    if (prev) {
      const [a, b, d] = prev;
      for (const yy of [0.37, 0.82]) beam([a, b + yy * high, d], [px, py + yy * high, pz], 0.15, wood, 'wood', 'wall');
    }
    prev = [px, py, pz];
  }
  q.reserve(x, z, w, 0.35, yaw);
}
