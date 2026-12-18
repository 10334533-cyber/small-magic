// Local coordinates expressed in metres above the lot's walkable floor.
// The same deterministic solids and dependencies are used by the simulation and renderer.
import * as T from 'three';
export const PI = Math.PI,
  TAU = PI * 2;
export const stone = 0xb5ab93,
  slate = 0x586075,
  oak = 0x70442c,
  wood = 0xa1623d,
  iron = 0x42454b;
export const gold = 0xe0a84b,
  linen = 0xffdfa2,
  warm = 0xffb346,
  leaf = 0x7fb343;
export const drum = new T.CylinderGeometry(0.5, 0.5, 1, 12);
export const cap = new T.ConeGeometry(0.5, 1, 12);
export const orb = new T.SphereGeometry(0.5, 12, 7);
export const dome = new T.SphereGeometry(0.5, 24, 9, 0, TAU, 0, PI / 2).scale(1, 2, 1).translate(0, -0.5, 0);
export const hoop = new T.TorusGeometry(0.47, 0.03, 5, 24).scale(1, 1, 1 / 0.06);
// Cloth shaders pin the leading edge at local -X while the other rings flex.
export const pennant = new T.BoxGeometry(1, 1, 1, 6, 2, 1);
export const wedge = (() => {
  const s = new T.Shape();
  s.moveTo(-0.5, -0.5);
  s.lineTo(0.5, -0.5);
  s.lineTo(0, 0.5);
  s.closePath();
  return new T.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
})();
export const trim = (parent, opts = {}) => ({ role: 'trim', parent, solid: false, ...opts });
export const door = (q, x, z, y = 0, yaw = 0) => {
  const phi = q.l.yaw + yaw;
  const p = { ...q.point(x, y, z), dx: Math.sin(phi), dz: Math.cos(phi) };
  q.l.doors.push(p);
  return p;
};
export const spot = (q, x, z, y = 0) => q.l.loot.push(q.point(x, y, z));
export function kit(ctx, l) {
  const c = Math.cos(l.yaw),
    s = Math.sin(l.yaw),
    bq = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), l.yaw);
  // A prettier lantern or another shelf shouldn't renumber destructible geometry.
  let solids = 0,
    details = 0;
  // Share the house kit's baked corner lighting with a bespoke interior.
  // The renderer consumes this frame once, while batching.
  let enclosure;
  const room = (halfW, halfD, eave, upper = 0) => {
    if (ctx.headless) return;
    const { x, y, z, yaw } = l;
    enclosure = { x, y, z, c, s, yaw, halfW, halfD, eave, upper, tall: upper > 0 };
  };
  const partID = (name, detail) => l.id + '/' + (name ?? (detail ? 'trim-' + details++ : solids++));
  const point = (x, y, z) => ({ x: l.x + c * x + s * z, y: l.y + y, z: l.z - s * x + c * z });
  const floor = (x, z) => {
    const p = point(x, 0, z);
    return ctx.world.ground(p.x, p.z) - l.y;
  };
  const add = (x, y, z, w, h, d, color, mat, role = 'wall', opt = {}) => {
    const detail = opt.solid === false && opt.parent != null;
    const id = partID(opt.name, detail);
    if (ctx.headless && detail) return id;
    const { pitch = 0, yaw = 0, roll = 0, quaternion, name, ...other } = opt;
    const q =
      quaternion || pitch || yaw || roll
        ? bq.clone().multiply(quaternion ?? new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')))
        : bq;
    if (enclosure) {
      const angles = quaternion ? new T.Euler().setFromQuaternion(q, 'YXZ') : null;
      other.room = enclosure;
      other.yaw = angles?.y ?? l.yaw + yaw;
      other.pitch = angles?.x ?? pitch;
      other.roll = angles?.z ?? roll;
    }
    return ctx.destruction.add({ id, group: l.id, ...point(x, y, z), w, h, d, quaternion: q, color, mat, role, ...other });
  };
  const beam = (a, b, t, col, mat, role = 'pillar', opt = {}) => {
    if (ctx.headless && opt.solid === false && opt.parent != null) return partID(opt.name, true);
    const dir = new T.Vector3(...b).sub(new T.Vector3(...a));
    const len = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), dir.normalize());
    return add(...a.map((v, i) => (v + b[i]) / 2), len, t, t, col, mat, role, { quaternion: q, ...opt });
  };
  const base = (w = l.w, d = l.d, color = stone, mat = 'stone') => {
    return add(0, -0.25, 0, w, 0.5, d, color, mat, 'floor', { foundation: true, name: 'foundation' });
  };
  return { l, add, point, beam, floor, base, room, ctx };
}
export function beamRoof(q, x, z, span, depth, bottom, rise, color, mat = 'slate') {
  const ids = [];
  for (const sign of [-1, 1]) {
    const roll = -sign * Math.atan2(rise, span / 2);
    ids.push(
      q.add(
        x + (span / 4) * sign,
        bottom + rise / 2,
        z,
        Math.hypot(rise, span / 2) + 0.15,
        0.24,
        depth,
        color,
        mat,
        'roof',
        { roll },
      ),
    );
  }
  return ids;
}
export function barrel(q, x, z, y = 0, k = 1) {
  const { add } = q;
  const b = add(x, y + 0.6 * k, z, 0.86 * k, 1.2 * k, 0.86 * k, wood, 'panel', 'prop', { geometry: drum });
  for (const v of [0.17, 1.02])
    add(x, y + v * k, z, 0.91 * k, 0.094 * k, 0.91 * k, iron, 'metal', 'trim', trim(b, { geometry: drum }));
  return b;
}
export function crate(q, x, z, y = 0, k = 1) {
  const { add } = q,
    b = add(x, y + 0.48 * k, z, k, 0.96 * k, k, 0xba8046, 'plank', 'prop');
  for (const v of [0.065, 0.895]) add(x, y + v * k, z, k * 1.05, 0.12 * k, k * 1.05, wood, 'wood', 'trim', trim(b));
  return b;
}
export function lantern(q, x, y, z, parent) {
  const { add } = q;
  add(x, y, z, 0.35, 0.49, 0.35, 0xffb652, 'lantern', 'trim', trim(parent, { light: true }));
  for (const v of [-0.26, 0.26]) add(x, y + v, z, 0.42, 0.087, 0.42, iron, 'metal', 'trim', trim(parent));
  add(x, y + 0.35, z, 0.48, 0.16, 0.48, 0x724530, 'metal', 'trim', trim(parent, { geometry: cap }));
  add(x, y + 0.45, z, 0.064, 0.107, 0.064, iron, 'metal', 'trim', trim(parent, { detail: 2 }));
}
// A faceted arch moulding over a clear opening. Non-physical stone fillets disappear with their lintel.
export function arch(q, x, y, z, r, rise, thick, depth, color, parent, n = 11) {
  let a = [x + r, y, z];
  for (let i = 1; i <= n; i++) {
    const u = (i * PI) / n,
      b = [x + r * Math.cos(u), y + rise * Math.sin(u), z];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    q.add(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      z,
      len + 0.04,
      thick,
      depth,
      color,
      'stone',
      'trim',
      trim(parent, { roll: Math.atan2(b[1] - a[1], b[0] - a[0]) }),
    );
    a = b;
  }
}
export function stairs(
  q,
  {
    x,
    z,
    dx = 0,
    dz = 1,
    width = 2.2,
    height = 3.6,
    base = 0,
    n = Math.ceil(height / 0.225),
    run = n * 0.35,
    mat = 'plank',
    color = wood,
    dress,
  },
) {
  const step = run / n,
    dy = height / n;
  const nodes = [q.point(x - dx * 0.45, base, z - dz * 0.45)];
  for (let i = 0; i < n; i++) {
    const y = base + dy * (i + 1),
      px = x + dx * (i + 0.5) * step,
      pz = z + dz * (i + 0.5) * step;
    const yaw = Math.atan2(dx, dz);
    const tread = q.add(px, y - 0.15, pz, width, 0.3, step + 0.015, color, mat, 'stair', { yaw });
    if (dress && !q.ctx.headless) dress(q, tread, px, y, pz, i, step, dy);
    nodes.push(q.point(px, y, pz));
  }
  nodes.push(q.point(x + dx * (run + 0.45), base + height, z + dz * (run + 0.45)));
  q.l.stairs.push(...nodes);
}
// Small single-windowed wall returned in three solid pieces. Window panes are purely visual.
export function fenestration(q, x, z, y, width, height, col, parent, yaw = 0) {
  const { add } = q,
    c = Math.cos(yaw),
    s = Math.sin(yaw);
  // Recess the pane between the mullions, then lap the rails over both
  // jambs. Keep the relief on both faces for views from inside and out.
  const trimBar = (u, v, w, h, depth, mat, color) =>
    add(x + c * u, y + v, z - s * u, w, h, depth, color, mat, 'trim', trim(parent, { yaw }));
  trimBar(0, 0, width, height, 0.105, 'leaded', col);
  for (const f of [-1, 1]) {
    trimBar(0, height * 0.5 * f, width + 0.22, 0.13, 0.165, 'wood', oak);
    trimBar(width * 0.5 * f, 0, 0.13, height, 0.137, 'wood', oak);
  }
  trimBar(0, 0, 0.078, height, 0.137, 'wood', oak);
}

export function porthole(q, x, y, z, yaw, r, parent, color = warm) {
  const { add } = q,
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  const frame = trim(parent, { yaw });
  add(x, y, z, r * 2, 0.17, r * 2, color, 'leaded', 'trim', { ...frame, pitch: PI / 2, geometry: drum });
  add(x + s * 0.06, y, z + c * 0.06, r * 2.14, r * 2.14, 0.23, oak, 'wood', 'trim', { ...frame, geometry: hoop });
  add(x + s * 0.11, y, z + c * 0.11, 0.097, r * 1.93, 0.1, oak, 'wood', 'trim', frame);
  add(x + s * 0.11, y, z + c * 0.11, r * 1.93, 0.097, 0.1, oak, 'wood', 'trim', frame);
}
export function table(q, x, z, { render = true, benches = [], dress = true } = {}) {
  const { add } = q;
  const top = add(x, 0.53, z, 2.63, 1.06, 1.41, 0xb3774a, 'plank', 'prop', { render });
  if (dress) {
    add(x, 1.07, z, 2.88, 0.12, 1.55, oak, 'wood', 'trim', trim(top));
    lantern(q, x, 1.43, z, top);
  }
  for (const f of [-1, 1]) {
    if (dress) add(x + f * 0.86, 1.29, z, 0.24, 0.31, 0.24, 0xc59048, 'metal', 'trim', trim(top, { geometry: drum }));
    benches.push(add(x, 0.31, z + 1.29 * f, 2.53, 0.63, 0.47, 0x9c673f, 'wood', 'prop', { render }));
  }
  return top;
}
