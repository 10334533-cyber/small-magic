// Presentation only. The structural graph has already settled before a frame
// of this runs. A hero roof slab can throw physical-looking chunks at a nearby
// player, while a remote ruin only needs its changed silhouette.
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { materialID } from './architecture-materials.js';
import { surfaceLight } from './destruction-light.js';
import { createContacts, fragmentGeometry, seat, slide } from './destruction-settle.js';

const gravity = 19.6,
  TAU = Math.PI * 2;
const crushed = new Color(0x967d5e),
  rotation = new Quaternion(),
  offset = new Vector3(),
  point = new Vector3(),
  matrix = new Matrix4(),
  size = new Vector3(),
  hue = new Color();
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const dist2 = (p, q) => (p.x - q.x) ** 2 + (p.y - q.y) ** 2 + (p.z - q.z) ** 2;
const dot = () => new Vector3();
const fallback = { x: 0, y: 0, z: 0 };

function pool(scene, material, limit, name, geom = new BoxGeometry(1, 1, 1)) {
  surfaceLight(geom, limit);
  const scale = new InstancedBufferAttribute(new Float32Array(limit * 3), 3),
    mat = new InstancedBufferAttribute(new Float32Array(limit), 1);
  geom.setAttribute('aScale', scale);
  geom.setAttribute('aMat', mat);
  const mesh = new InstancedMesh(geom, material, limit);
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.name = name;
  mesh.count = 0;
  mesh.visible = false;
  mesh.setColorAt(0, hue);
  for (const a of [mesh.instanceMatrix, mesh.instanceColor, scale, mat]) a.setUsage(DynamicDrawUsage);
  scene.add(mesh);
  return {
    mesh,
    scale,
    mat,
    dispose() {
      scene.remove(mesh);
      mesh.dispose();
      geom.dispose();
    },
  };
}

// Variable quality can change mid-fight, so it needs the largest buffers.
// A fixed Performance session only allocates its existing Low budget.
const movingLow = 120, movingHigh = 700, settledLow = 180, settledHigh = 760;
function uploadPrefix(attribute, count) {
  attribute.clearUpdateRanges();
  if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}

export function createDebris(ctx, material, model, compact = false) {
  const { world, scene, fx } = ctx;
  const movingCapacity = compact ? movingLow : movingHigh;
  let low, high, limit, range;
  const { mesh, scale, mat, dispose } = pool(scene, material, movingCapacity, 'Bellwater — local flying debris');
  const all = Array.from({ length: movingCapacity }, () => ({
    pos: dot(),
    vel: dot(),
    axis: dot(),
    q: new Quaternion(),
    size: dot(),
    color: new Color(),
    age: 0,
    life: 0,
    bounces: 0,
    spin: 0,
    material: 0,
    still: false,
    rest: 0,
  }));
  let next = 0,
    count = 0,
    awake = 0,
    seed = 1234,
    dirty = true;
  function regrade(quality) {
    low = quality === 'low';
    high = quality === 'high';
    limit = Math.min(movingCapacity, low ? movingLow : high ? movingHigh : 360);
    range = low ? 62 : high ? 160 : 105;
    if (count > limit) {
      // Compact in place on a downgrade. Airborne pieces take precedence
      // over those already fading on the ground.
      let keep = 0;
      for (let pass = 0; pass < 2; pass++) {
        for (let i = keep; i < count && keep < limit; i++) {
          const b = all[i];
          if (b.age >= b.life || (!pass && b.still)) continue;
          all[i] = all[keep];
          all[keep++] = b;
        }
        if (!pass) awake = keep;
      }
      count = keep;
      mesh.count = Math.min(mesh.count, count);
      mesh.visible = mesh.count > 0;
      dirty = true;
    }
    next = count % limit;
  }
  regrade(ctx.quality);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rnd = (a) => (2 * random() - 1) * a;
  const eye = () => ctx.camera?.position ?? ctx.walker?.feet ?? fallback;
  function get() {
    const b = all[next];
    next = (next + 1) % limit;
    count = Math.min(limit, count + 1);
    b.age = 0;
    b.bounces = 0;
    b.still = false;
    b.life = 5 + random() * 3;
    b.rest = 0;
    b.spin = rnd(7);
    b.axis.set(rnd(1), rnd(1), rnd(1)).normalize();
    dirty = true;
    return b;
  }
  function dust(p, amount) {
    if (!fx || amount < 0.08) return;
    fx.spawn({
      kind: 2,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: rnd(0.7),
      vy: 0.5 + rnd(0.4),
      vz: rnd(0.7),
      life: 0.45 + random() * 0.6,
      size: [0.25 * amount, 1.7 * amount],
      colour: [0.66, 0.51, 0.34],
      alpha: 0.22,
      drag: 1.6,
    });
  }
  function toss(b, p, pressure) {
    b.vel.copy(b.pos).sub(p);
    if (b.vel.lengthSq() < 0.03) b.vel.set(rnd(1), 1, rnd(1));
    b.vel.normalize().multiplyScalar((3 + 2 * random()) * pressure);
    b.vel.x += rnd(0.55 + pressure);
    b.vel.z += rnd(0.55 + pressure);
    b.vel.y = Math.max(-1, b.vel.y * 0.45) + pressure * (2 + random() * 2.5);
    b.spin *= 0.4 + pressure * 0.5;
    b.rest = Math.min(0.29, Math.max(0.04, Math.min(b.size.x, b.size.y, b.size.z) * 0.38));
  }
  function collapse(changed, parts, info) {
    if (!info) return;
    const { point: p, radius, power } = info;
    if (dist2(p, eye()) > (range + radius) ** 2) return;
    // Fairly sample the whole affected area under load, never just the
    // first structures in identifier order. A slab spans multiple fragments.
    const budget = Math.min(limit, Math.ceil((low ? 16 : 40) * power * 1.8 + radius * (low ? 4 : 15)));
    const quota = Math.max(1, Math.ceil(budget * 0.84));
    const stride = Math.max(1, changed.length / Math.max(1, quota * 0.6));
    let emitted = 0;
    for (let idx = 0; idx < changed.length && emitted < quota; idx += stride) {
      const part = parts.get(changed[Math.floor(idx)]);
      const { x, y, z, w, h, d, quaternion } = part;
      if (part.hidden || dist2(part, eye()) > (range + radius) ** 2) continue;
      const span = Math.sqrt(dist2(p, part)),
        mag = clamp(1 - span / (radius + 2), 0, 1);
      const pressure = power * (0.05 + 0.95 * mag);
      const divisions = low ? 1.9 : 1.35;
      let u = clamp(Math.round(w / divisions), 1, 6),
        v = clamp(Math.round(h / divisions), 1, 5),
        l = clamp(Math.round(d / divisions), 1, 6);
      const n = u * v * l;
      const tiles = Math.min(n, Math.max(1, Math.floor((quota - emitted) / Math.max(1, (changed.length - idx) / stride)) + 1));
      for (let i = 0; i < tiles && emitted < quota; i++) {
        const b = get(),
          k = Math.min(n - 1, Math.floor(((i + random()) * n) / tiles));
        emitted++;
        b.q.fromArray(quaternion);
        offset.set(
          (((k % u) + 0.5) / u - 0.5) * w,
          (((Math.floor(k / u) % v) + 0.5) / v - 0.5) * h,
          ((Math.floor(k / (u * v)) + 0.5) / l - 0.5) * d,
        );
        b.pos.set(x, y, z).add(offset.applyQuaternion(b.q));
        // Unsupported pieces fold in on themselves. A direct impact has a
        // radial impulse and splinters the nearby panel into smaller pieces.
        const f = clamp(1 - 0.47 * mag + 0.08 * rnd(1), 0.42, 1);
        b.size.set(Math.min(2.6, w / u) * f, Math.min(2.6, h / v) * f, Math.min(2.6, d / l) * f);
        b.color.copy(part.color ?? hue.setHex(0xb49879)).multiplyScalar(0.84 + random() * 0.24);
        b.material = materialID(part.mat);
        if (part.mat === 'grass') {
          // A sod roof tears into low, earthy clumps rather than masonry.
          b.size.multiplyScalar(.61);
          b.size.y *= .39;
          b.color.lerp(hue.setHex(0x75553a), .54);
        }
        toss(b, p, pressure);
        if (emitted % 4 === 1 && emitted < 80) dust(b.pos, Math.min(2, 0.8 + power * 0.3));
      }
    }
    // Shop stock, window trim and coloured awnings come away with their
    // support. Recover a few actual poses from the static instance buffers
    // so a bookseller's shelves and a mill shed scatter different debris.
    const step = Math.max(1, changed.length / Math.max(1, budget - emitted));
    for (let j = 0; j < changed.length && emitted < budget; j += step) {
      const part = parts.get(changed[Math.floor(j)]),
        draw = part.debrisDraw ?? part.draw;
      if (!draw?.length || dist2(part, eye()) > (range + radius) ** 2) continue;
      const n = Math.min(draw.length, changed.length < 12 ? (low ? 3 : 7) : 2);
      for (let k = 0; k < n && emitted < budget; k++) {
        const { batch, i, detail, tier } = draw[Math.floor(((k + random()) * draw.length) / n)];
        if (!detail || tier > batch.tier) continue;
        const b = get();
        emitted++;
        matrix.fromArray(batch.poses, i * 16).decompose(b.pos, b.q, b.size);
        const mag = clamp(1 - Math.sqrt(dist2(p, b.pos)) / (radius + 2), 0, 1);
        b.size.multiplyScalar(Math.min(1, 1.25 / Math.max(b.size.x, b.size.y, b.size.z)));
        b.color.fromArray(batch.mesh.instanceColor.array, i * 3);
        b.material = batch.mesh.geometry.attributes.aMat.getX(i);
        // A flower mesh spans a whole planted patch. Break off a few
        // petals or a clod of turf, not a box the size of the patch.
        if (b.material === materialID('bouquet')) {
          b.size.multiplyScalar(.17);
          b.size.y *= .36;
          b.material = materialID('plain');
        } else if (b.material === materialID('grass')) {
          b.size.multiplyScalar(.47);
          b.size.y *= .39;
        }
        b.life = 1.4 + random() * 2.7;
        toss(b, p, power * (0.07 + mag));
        b.spin *= 1.4;
      }
    }
    awake = Math.min(count, awake + emitted);
  }
  function heave(x, z, r, { sods = 12, clods = 18, power = 1 } = {}) {
    point.set(x, world.ground(x, z), z);
    if (dist2(point, eye()) > (range + r) ** 2) return;
    const amount = Math.min(low ? 16 : high ? 96 : 48, sods + clods);
    for (let i = 0; i < amount; i++) {
      const b = get(),
        theta = random() * TAU,
        rad = (0.55 + 0.44 * random()) * r,
        dx = Math.cos(theta),
        dz = Math.sin(theta);
      const px = x + dx * rad,
        pz = z + dz * rad;
      b.pos.set(px, world.ground(px, pz) + 0.16, pz);
      b.q.setFromAxisAngle(b.axis, theta);
      const sod = i < (amount * sods) / (sods + clods),
        len = (sod ? 0.23 : 0.07) + random() * (sod ? 0.34 : 0.15);
      b.size.set(len, len * (0.3 + random() * 0.55), len * (0.65 + random() * 0.32));
      b.color.setHex(sod && random() < 0.55 ? 0x81933f : 0x905839).multiplyScalar(0.68 + 0.5 * random());
      b.material = 0;
      const speed = (1.2 + 6 * random()) * power;
      b.vel.set(dx * speed, (4 + 8 * random()) * power, dz * speed);
      b.rest = 0.04;
      b.life = 2.6 + random() * 1.6;
      if (i % 5 === 1) dust(b.pos, 0.84);
    }
    awake = Math.min(count, awake + amount);
  }
  function update(dt) {
    if (!count) return;
    awake = 0;
    let used = 0;
    for (let i = 0; i < count; i++) {
      const b = all[i];
      if (b.age >= b.life) continue;
      b.age += dt;
      if (b.age >= b.life) {
        dirty = true;
        continue;
      }
      if (!b.still) awake++;
      if (!b.still && dt > 0) {
        b.vel.y -= gravity * dt;
        b.pos.addScaledVector(b.vel, dt);
        rotation.setFromAxisAngle(b.axis, b.spin * dt);
        b.q.premultiply(rotation);
        const ground = world.ground(b.pos.x, b.pos.z) + b.rest;
        if (b.pos.y < ground && b.vel.y <= 0) {
          b.pos.y = ground;
          if (b.bounces === 0 && b.vel.y < -6 && i % 9 === 0) dust(b.pos, Math.min(1.4, b.size.length()));
          if (b.bounces < 5 && slide(world, b.pos, b.vel)) {
            b.bounces++;
            b.spin *= 0.7;
          } else if (++b.bounces >= 2 || b.vel.y > -1.7) {
            b.still = true;
            // A long upright timber comes to rest on its broad side.
            if (b.size.y > b.size.x) {
              const x = b.size.x;
              b.size.x = b.size.y;
              b.size.y = x;
            }
            b.size.y = Math.min(0.2, 2 * b.rest);
            b.size.x = Math.min(1.48, b.size.x);
            b.size.z = Math.min(0.63, b.size.z);
            seat(world, model, b.pos, b.q, b.size, b.spin, false);
            b.life = Math.min(b.life, b.age + 0.7 + random() * 0.94);
            dirty = true;
          } else {
            b.vel.x *= 0.47;
            b.vel.z *= 0.47;
            b.vel.y *= -0.25;
            b.spin *= 0.6;
          }
        }
      }
      size.copy(b.size).multiplyScalar(clamp((b.life - b.age) * 1.7, 0, 1));
      mesh.setMatrixAt(used, matrix.compose(b.pos, b.q, size));
      if (dirty) {
        mesh.setColorAt(used, b.color);
        scale.setXYZ(used, b.size.x, b.size.y, b.size.z);
        mat.setX(used, b.material);
      }
      used++;
    }
    mesh.count = used;
    mesh.visible = used > 0;
    if (used) {
      uploadPrefix(mesh.instanceMatrix, used);
      if (dirty) {
        uploadPrefix(mesh.instanceColor, used);
        uploadPrefix(scale, used);
        uploadPrefix(mat, used);
      }
    } else next = count = 0;
    dirty = false;
  }
  function reset() {
    mesh.count = 0;
    mesh.visible = false;
    awake = count = next = 0;
    seed = 1234;
  }
  // The WebGL sandbox uses the live prefix to apply wind and record Time.
  // No per-frame snapshot, observer or extra buffer on the native path.
  function visit(consume) {
    let n = 0;
    for (let i = 0; i < count; i++) {
      const b = all[i];
      if (b.age >= b.life) continue;
      consume?.(b, n);
      n++;
    }
    return n;
  }
  function restore(amount, read) {
    if (!amount) return reset();
    count = Math.min(amount, limit);
    for (let i = 0; i < count; i++) read(all[i], i);
    next = count % limit;
    dirty = true;
    update(0);
  }
  return {
    collapse,
    heave,
    visit,
    restore,
    update,
    reset,
    dispose,
    get awake() {
      return awake;
    },
    regrade,
    get limit() {
      return limit;
    },
  };
}

// After the large moving fragments dissipate, a scatter of splintered beams
// and masonry marks each breach. Rebuild this one local draw only when the
// nearby ground, damage or viewpoint changes. A returning player and a late
// joiner derive the same scatter directly from the persistent broken IDs.
function fingerprint(id) {
  let seed = 2166136261;
  for (let i = 0; i < id.length; i++) seed = Math.imul(seed ^ id.charCodeAt(i), 16777619);
  return seed >>> 0;
}
const timber = new Set(['plank', 'wood', 'panel', 'log', 'thatch']);
export function createRubble(ctx, model, material, compact = false) {
  const { world, scene } = ctx;
  const settledCapacity = compact ? settledLow : settledHigh;
  let limit, range;
  const {
    mesh,
    scale,
    mat,
    dispose: release,
  } = pool(scene, material, settledCapacity, 'Bellwater — settled rubble', fragmentGeometry());
  const contacts = createContacts(scene, settledCapacity);
  // A walk through a ruin reorders hundreds of nearby fragments. Moving
  // a seated fragment between draw slots must not re-run the slope and
  // floor searches. Copy each attribute through one shared matrix-sized
  // scratch buffer, so swaps and longer cycles are safe in either order.
  const streams = [mesh.instanceMatrix, mesh.instanceColor, scale, mat, contacts.transforms];
  const scratch = new Float32Array(16 * settledCapacity);
  function reorder(n) {
    for (const { array, itemSize } of streams) {
      scratch.set(array);
      for (let i = 0; i < n; i++) {
        const from = view[i].slot;
        if (from < 0 || from === i) continue;
        const src = from * itemSize, dst = i * itemSize;
        for (let j = 0; j < itemSize; j++) array[dst + j] = scratch[src + j];
      }
    }
  }
  function dispose() {
    release();
    contacts.dispose();
  }
  const ruins = new Map(),
    view = [],
    shown = [],
    last = new Vector3();
  let dirty = false,
    delay = 0,
    seed = 0;
  function regrade(quality) {
    limit = Math.min(settledCapacity, quality === 'low' ? settledLow : quality === 'high' ? settledHigh : 420);
    range = quality === 'low' ? 38 : quality === 'high' ? 92 : 62;
    mesh.count = Math.min(mesh.count, limit);
    contacts.show(mesh.count);
    if (ruins.size) dirty = true;
  }
  regrade(ctx.quality);
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function changed(ids, origin) {
    for (const id of ids) {
      const p = model.parts.get(id);
      if (!p.broken) {
        ruins.delete(id);
        continue;
      }
      if (p.hidden || !p.solid || p.w * p.h * p.d < 0.034 || p.mat === 'cloth' || p.mat === 'glass') continue;
      ruins.set(id, { p, seed: fingerprint(id), distance: 0, slot: -1 });
    }
    // Local impacts shed their visible fragments first. A silent snapshot
    // can settle immediately, including a respawn that restores the map.
    if (!origin) delay = 0;
    else if (!dirty) delay = Math.min(1.4, 0.52 + origin.radius * 0.05);
    dirty = true;
    if (!ruins.size) reset();
  }
  function place(owner, i) {
    const { p } = owner;
    seed = owner.seed;
    const beam = timber.has(p.mat);
    const span = Math.max(p.w, p.h, p.d),
      radius = 0.32 + Math.min(1.55, span * 0.22);
    const x = p.x + (random() * 2 - 1) * radius,
      z = p.z + (random() * 2 - 1) * radius;
    const yaw = random() * TAU;
    const length = Math.min(span, beam ? 0.48 + 1.01 * random() : 0.28 + 0.51 * random());
    const width = Math.min(length, beam ? 0.12 + 0.16 * random() : 0.22 + 0.32 * random());
    // Keep fragments low enough to read as litter, never as false cover.
    const height = beam ? 0.096 + random() * 0.105 : 0.13 + random() * 0.167;
    size.set(length, height, width);
    point.set(x, 0, z);
    const h = seat(world, model, point, rotation, size, yaw, true);
    contacts.place(i, point, rotation, size, h);
    mesh.setMatrixAt(i, matrix.compose(point, rotation, size));
    hue.copy(p.color);
    if (!beam) hue.lerp(crushed, 0.24 + random() * 0.47);
    mesh.setColorAt(i, hue.multiplyScalar(0.46 + 0.47 * random()));
    scale.setXYZ(i, size.x, size.y, size.z);
    mat.setX(i, materialID(p.mat));
  }
  function update(dt, camera) {
    if (!ruins.size) return;
    const eye = camera?.position ?? fallback;
    if (delay > 0) {
      delay -= dt;
      if (delay > 0) return;
    }
    if (!dirty && dist2(eye, last) < 16) return;
    const refresh = dirty;
    dirty = false;
    last.copy(eye);
    view.length = 0;
    for (const entry of ruins.values()) {
      entry.distance = dist2(eye, entry.p);
      if (entry.distance <= range * range) view.push(entry);
    }
    if (view.length > limit) view.sort((a, b) => a.distance - b.distance || a.seed - b.seed);
    const n = (mesh.count = Math.min(view.length, limit));
    let upload = false, moved = false;
    for (let i = 0; i < n; i++) {
      const entry = view[i];
      // Trust a slot only for the previous visible set. A re-entering
      // fragment may have been excavated while its street was offscreen.
      if (refresh || shown[entry.slot] !== entry) entry.slot = -1;
      if (entry.slot === i) continue;
      upload = true;
      if (entry.slot >= 0) moved = true;
    }
    if (moved) reorder(n);
    for (let i = 0; i < n; i++) {
      const entry = view[i];
      if (entry.slot < 0) place(entry, i);
      entry.slot = i;
      shown[i] = entry;
    }
    shown.length = n;
    contacts.show(n);
    mesh.visible = n > 0;
    if (upload) for (const stream of streams) uploadPrefix(stream, n);
    view.length = 0;
  }
  function reset() {
    mesh.count = 0;
    mesh.visible = dirty = false;
    contacts.show(0);
    delay = 0;
    ruins.clear();
    view.length = shown.length = 0;
  }
  function dig(box) {
    if (!ruins.size) return;
    // A centre within range can scatter 1.87 m, slide up to 7 * 0.61 m
    // and still sample another metre across its final footprint.
    const reach = range + 8;
    if (!box || !(box[0] > last.x + reach || box[2] < last.x - reach || box[1] > last.z + reach || box[3] < last.z - reach))
      dirty = true;
  }
  return {
    changed,
    update,
    dig,
    reset,
    dispose,
    get visible() {
      return mesh.count;
    },
    regrade,
    get limit() {
      return limit;
    },
  };
}
