// Spell-specific motion of detached solids. Static damage uses the same
// structural graph as ordinary explosions, independently of the draw cap.
import { Quaternion, Vector3 } from 'three';

const { max, min, cos, sin, hypot } = Math;
const flat = (a, b) => hypot(a.x - b.x, a.z - b.z);
const clamp = (u) => min(1, max(0, u));
const smooth = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };

export function fallbackFields({ world, model, motion, select, detach, fell, flatten }, peer = false) {
  // Both casters share one bounded pool. A release only throws the pieces
  // picked up by this caster, even when both are casting the same spell.
  const orbitTag = peer ? 'peer:orbit' : 'orbit', moonTag = peer ? 'peer:moon' : 'moon';
  const twistTag = peer ? 'peer:twist' : 'twist', pressTag = peer ? 'peer:press' : 'press';
  const a = new Vector3(), b = new Vector3(), target = new Vector3(), rot = new Quaternion();
  const waiting = new Map(), due = new Map();
  let tall = 0, pressTop = null;
  function clear() {
    waiting.clear();
    due.clear();
    tall = 0;
    pressTop = null;
  }
  function carry(p, kind, c) {
    const h = motion.take(p, kind === pressTag ? 'press' : kind);
    if (!h) return;
    h.kind = kind;
    if (kind === twistTag) {
      h.angle = Math.atan2(p.z - c.z, p.x - c.x);
      h.height = max(0.4, p.y - c.y);
    } else if (kind === pressTag) {
      h.height = max(0.1, p.y - world.ground(p.x, p.z));
      h.out = new Vector3(p.x - (c?.x ?? p.x), 0, p.z - (c?.z ?? p.z));
      h.out.setLength((0.25 + 0.75 * h.factor) * min(3.2, 0.5 + h.height * 0.16));
    }
  }
  function replay(entries, kind, c, trunk = null) {
    if (kind !== twistTag && kind !== orbitTag && kind !== moonTag && kind !== pressTag) return;
    for (const entry of entries) {
      const p = trunk ? trunk(entry) : model.parts.get(entry);
      if (trunk || p?.broken) carry(p, kind, c);
    }
  }
  // Scan a field's broad phase at most twenty times a second. Keep the
  // motion of individual pieces at render rate. On a closing hole, take
  // the full last shell immediately, even on a short frame.
  function capture(kind, c, r, rate, dt, force = false, most = 1000) {
    if (!(dt > 0 && r > 0 && rate > 0)) return;
    const elapsed = (due.get(kind) ?? 0) + dt;
    if (elapsed < 0.05 && due.has(kind) && !force) {
      due.set(kind, elapsed);
      return;
    }
    due.set(kind, 0);
    const room = max(0, most - motion.held);
    if (!room) return;
    const available = max(0, min(motion.limit(), room) - motion.live.length);
    const column = kind === twistTag;
    const test = p => {
      if (column && p.y - c.y > 9) return false;
      const distance = hypot(c.x - p.x, c.z - p.z, column ? 0 : p.y - c.y);
      if (distance > r) return false;
      return force || Math.random() < elapsed * rate * (1 - distance / r) ** (column ? 1.5 : 2);
    };
    const take = p => carry(p, kind, c);
    const selected = select(c, r, test);
    // Bias a crowded response toward the source, not array insertion order.
    // A spell can specify its own maximum intake, separate from the
    // presentation budget that limits the number actually drawn.
    if (selected.length > room || (available && selected.length > available))
      selected.sort((p, q) => flat(p, c) - flat(q, c));
    if (selected.length > room) selected.length = room;
    const field = { channel: kind, centre: c };
    detach(selected, null, take, field);
    fell(c, r, test, take, null, field);
  }

  function orbit(c, normal, reach, radius, shut, dt) {
    capture(orbitTag, c, reach, 3.2, dt, shut > 0);
    a.set(Math.abs(normal.y) > 0.9 ? 1 : 0, Math.abs(normal.y) > 0.9 ? 0 : 1, 0);
    a.cross(normal).normalize();
    b.crossVectors(normal, a).normalize();
    for (const h of motion.live) {
      if (h.kind !== orbitTag) continue;
      h.t += dt;
      const rho = 1.5 + 2.5 * h.factor ** 1.4;
      h.angle += dt * 3.2 * (1 + 7 * shut) / rho ** 1.5;
      const r = radius * rho * (1 - 0.7 * shut);
      target.copy(c).addScaledVector(a, r * cos(h.angle)).addScaledVector(b, r * sin(h.angle));
      target.addScaledVector(normal, (h.factor - 0.5) * 0.5 * radius);
      target.lerp(h.from, 1 - smooth(h.t / (1.3 + 0.9 * h.factor)));
      motion.move(h, target, dt);
    }
  }
  function twist(tw, dt) {
    if (tw.on) capture(twistTag, tw, tw.reach, 4, dt);
    else due.delete(twistTag);
    for (const h of motion.live) {
      if (h.kind !== twistTag) continue;
      if (tw.on) {
        h.t += dt;
        h.height += dt * (2.5 + 3.5 * h.factor);
        const u = clamp(h.height / tw.H), bend = u ** 1.6, sway = 1.4 * u * (1 - 0.3 * u);
        const r = (tw.r0 + (tw.r1 - tw.r0) * u ** 1.8) * (0.9 + 0.6 * h.factor) + 0.6;
        h.angle += dt * 13 / (1 + r * 0.5);
        target.set(
          tw.x + tw.lx * bend + sin(u * 5 + tw.now * 0.9) * sway + r * cos(h.angle),
          tw.y + h.height,
          tw.z + tw.lz * bend + cos(u * 4.2 + tw.now * 0.7) * sway + r * sin(h.angle),
        );
        target.lerp(h.from, 1 - smooth(h.t / 0.8));
        motion.move(h, target, dt);
        if (h.height <= tw.H * (0.3 + 0.5 * h.factor)) continue;
      }
      h.v.x += cos(h.angle) * 5;
      h.v.z += sin(h.angle) * 5;
      motion.free(h);
    }
  }
  function moon(c, radius, turn, g, reach, rate, dt, hurry = false, loose = 1, inner = 0, most = 1000, eat = false) {
    capture(moonTag, g, reach, rate, dt, false, most);
    const haste = hurry === true ? 6 : hurry || 1;
    rot.setFromAxisAngle(a.set(turn[0], turn[1], turn[2]).normalize(), turn[3]);
    let stones = 0;
    for (const h of motion.live) {
      if (h.kind !== moonTag || h.dead) continue;
      h.t += dt * haste;
      const progress = clamp(h.t / (1.5 + 1.3 * h.factor));
      if (eat && progress === 1) {
        h.dead = true;
        continue;
      }
      const y = 2 * h.factor - 1, span = Math.sqrt(max(0, 1 - y * y));
      const r = inner + (max(0.5, radius - 0.23 - h.factor * 0.52) - inner) * loose;
      target.set(cos(h.angle) * span, y, sin(h.angle) * span).applyQuaternion(rot).multiplyScalar(r).add(c);
      const u = progress ** 4.2;
      target.lerp(h.from, 1 - u * u);
      target.y += 2 * u * (1 - u) * max(3, (c.y - h.from.y) * 0.42);
      motion.move(h, target, dt);
      if (progress === 1) h.q.copy(rot).multiply(h.q0);
      stones++;
    }
    return stones;
  }

  // Gaze lowers a lid through the selected structures. Lower floors remain
  // fully solid and drawn until the lid reaches them. Nothing outside the
  // mark is selected, though connected roofs can still lose their support.
  function squashTake(c, radius) {
    const next = select(c, radius, p => !waiting.has(p) && flat(p, c) <= radius);
    for (const p of next) {
      const height = p.top - world.ground(p.x, p.z);
      tall = max(tall, height);
      waiting.set(p, { height, c: { x: c.x, y: c.y, z: c.z } });
    }
    return next.length + flatten(c, radius);
  }
  function squashTo(left, dt) {
    const lid = tall * clamp(left), broken = [];
    for (const [p, seat] of waiting) {
      if (p.broken) waiting.delete(p);
      else if (seat.height > lid || left < 0.06) broken.push(p);
    }
    if (broken.length) detach(broken, null, p => carry(p, pressTag, waiting.get(p)?.c),
      { channel: pressTag, centre: waiting.get(broken[0]).c });
    for (const p of broken) waiting.delete(p);
    let n = waiting.size;
    for (const h of motion.live) {
      if (h.kind !== pressTag) continue;
      n++;
      const y = min(h.height, lid);
      const progress = 1 - y / h.height;
      target.copy(h.from).addScaledVector(h.out, progress);
      target.y = world.ground(target.x, target.z) + max(0.16, y);
      h.t += dt;
      motion.move(h, target, dt);
      h.q.setFromAxisAngle(h.axis, progress * (0.5 + 1.3 * h.factor)).multiply(h.q0);
    }
    return n;
  }
  function squashEnd() {
    let n = waiting.size;
    waiting.clear();
    tall = 0;
    for (const h of motion.live) if (h.kind === pressTag) {
      motion.free(h);
      n++;
    }
    return n;
  }
  function wind(apply) {
    for (const h of motion.live) if (!h.kind) apply(h.p, h.v);
    model.flying?.visit(b => {
      if (!apply(b.pos, b.vel)) return;
      b.still = false;
      b.bounces = 0;
    });
  }
  // Only detached pieces respond to light air. A puff crossing an intact
  // wall should not turn into a demolition spell.
  function puff(c, from, to, speed, far) {
    let n = 0;
    wind((p, velocity) => {
      const d = flat(p, c);
      if (d < from || d >= to || d > far) return false;
      const v = speed * (1 - d / far);
      velocity.addScaledVector(a.set(p.x - c.x, 0, p.z - c.z).normalize(), v);
      velocity.y += 0.35 * v;
      n++;
      return true;
    });
    return n;
  }
  function wave(c, from, to, far, speed, hold = 0.32) {
    const crossed = p => {
      const d = flat(p, c);
      return d >= from && d < to && d <= far;
    };
    const parts = select(c, to, p => {
      if (!crossed(p)) return false;
      const f = 1 - flat(p, c) / far;
      return f >= hold || p.y - world.ground(p.x, p.z) >= 1 + 16 * (hold - f);
    });
    const count = fell(c, to, crossed, null, c);
    puff(c, from, to, speed, far);
    return count + detach(parts, null, p => {
      const h = motion.take(p, '');
      if (!h) return;
      const v = speed * clamp(1 - flat(p, c) / far) ** 0.8;
      h.v.set(p.x - c.x, 0, p.z - c.z).setLength(v);
      h.v.y = (0.22 + 0.36 * h.factor) * v;
    });
  }
  function push(x, z, dx, dz, wide, accel, dt) {
    if (!(wide > 0 && dt > 0 && accel > 0)) return;
    wind((p, velocity) => {
      const d = hypot(p.x - x, p.z - z);
      if (d >= wide) return false;
      velocity.addScaledVector(a.set(dx, 0.15, dz), (1 - d / wide) * accel * dt);
      return true;
    });
  }
  function press(c, r, accel, crush, dt, way) {
    way ??= { x: 0, y: -1, z: 0 };
    const parts = select(c, r, p => hypot(p.x - c.x, p.y - c.y, p.z - c.z) <= r);
    pressTop = null;
    for (const p of parts) pressTop = max(p.top, pressTop ?? -Infinity);
    if (crush > 0) {
      const height = p => a.subVectors(c, p).dot(way);
      const heights = parts.map(height);
      const hi = max(...heights), lo = min(...heights);
      detach(parts.filter(p => height(p) >= hi - crush * (hi - lo + 0.5)));
    }
    wind((p, velocity) => {
      if (p.distanceTo(c) > r) return false;
      velocity.addScaledVector(way, accel * dt);
      return true;
    });
    return parts.length;
  }
  return {
    clear, replay,
    get tall() { return tall; },
    get top() { return pressTop; },
    api: {
      orbit, twist, moon, squashTake, squashTo, squashEnd, press, wave, puff, push,
      moonBurst(c, speed, keep = 1) { due.delete(moonTag); motion.launch(c, speed, moonTag, keep); },
      fling(c, speed) { due.delete(orbitTag); motion.launch(c, speed, orbitTag); flatten(c, 26); },
      gust(x, z, dx, dz, wide, power) {
        const c = { x, z }, r = wide * 0.7 + 1;
        const source = { x: x - dx * 200, z: z - dz * 200 };
        return fell(c, r, t => power >= (t.kind === 'pine' ? 0.5 : 0.8) && flat(t, c) <= r, null, source);
      },
    },
  };
}
