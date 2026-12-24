import { Quaternion, Vector3 } from 'three';
import { Walker } from '../player.js';
import { SPELLS } from '../spells.js';

const STEP = 1 / 20;
const UPRIGHT = [0, 0];
const VECTORS = ['p', 'eye', 'tip', 'v'];

// The other player's page owns movement, including standing on a roof, being
// lifted by a spell and landing on newly broken ground. Never simulate it twice.
export function createAvatar({ world, model, walker, me, camera, staff, spells }) {
  const remote = new Walker(world);
  const tip = new Vector3(), focus = new Vector3(), direction = new Vector3();
  const rotation = new Quaternion(), aim = new Quaternion();
  const frame = { p: [], eye: [], tip: [], q: [], v: [], y: 0, pitch: 0 };
  const fly = [0, 0, 0];
  let target = null, remaining = 0, age = 0, enabled = true;
  if (model) model.body.visible = false;

  function read() {
    // main.js routes staff.tip to the held crystal in third person.
    if (staff) staff.tip(camera, tip);
    else if (me) me.held.heart(tip);
    else tip.copy(camera.position);
    const cast = spells?.cast;
    return {
      p: walker.feet.toArray(), v: walker.vel.toArray(), y: walker.yaw, pitch: walker.pitch,
      fov: camera.fov, aspect: camera.aspect,
      q: camera.quaternion.toArray(), eye: camera.position.toArray(), tip: tip.toArray(),
      hand: SPELLS[spells?.selected]?.key ?? cast?.key ?? 'fire',
      down: Boolean(cast?.holding || cast?.pour || spells?.casting),
      grounded: walker.grounded, dash: walker.hang, levitating: walker.aloft != null,
    };
  }

  function receive(next) {
    if (!enabled) return;
    direction.fromArray(next.p).sub(remote.feet);
    const snap = !target || next.warp || age > .5 || direction.lengthSq() > 12 ** 2;
    // A dash shoves the walker separately from its walking velocity. Tip the
    // body along the measured displacement, including straight up and down.
    if (next.dash && !snap && direction.lengthSq() > .0001) direction.normalize().toArray(fly);
    else if (!next.dash || snap) fly.fill(0);
    target = next;
    age = 0;
    aim.fromArray(next.q).normalize();
    // Start at the currently displayed pose, even when two packets arrive
    // together. Bound the delay to less than two samples after a burst.
    remaining = snap ? 0 : Math.min(.085, remaining + STEP);
    if (snap) update(0);
  }

  function update(dt) {
    if (!target) return null;
    age += dt;
    const t = remaining > dt ? dt / remaining : 1;
    remaining = Math.max(0, remaining - dt);
    for (const key of VECTORS) {
      const a = frame[key], b = target[key];
      for (let i = 0; i < 3; i++) a[i] = t === 1 ? b[i] : a[i] + (b[i] - a[i]) * t;
    }
    rotation.slerp(aim, t).toArray(frame.q);
    const turn = target.y - frame.y;
    frame.y = t === 1 ? target.y : frame.y + Math.atan2(Math.sin(turn), Math.cos(turn)) * t;
    frame.pitch = t === 1 ? target.pitch : frame.pitch + (target.pitch - frame.pitch) * t;
    frame.hand = target.hand;
    frame.fov = target.fov;
    frame.aspect = target.aspect;
    frame.guard = target.guard === true;
    frame.down = target.down;
    frame.grounded = target.grounded;
    frame.dash = target.dash && age < .2;
    frame.levitating = target.levitating;
    if (age > .2) frame.v.fill(0);
    remote.feet.fromArray(frame.p);
    remote.vel.fromArray(frame.v);
    remote.speed = Math.hypot(remote.vel.x, remote.vel.z);
    remote.yaw = frame.y;
    remote.pitch = frame.pitch;
    remote.grounded = frame.grounded;
    remote.hang = frame.dash;
    remote.aloft = frame.levitating ? remote.feet.y : null;
    return frame;
  }

  // Run after the friend's spell effects have supplied the staff pose.
  function drive(dt, pose) {
    if (!target || !model) return;
    const { p, v, y: yaw, pitch } = frame;
    // Use the wizard's neck and head tracking. At rest, let the existing
    // idle and foot placement animations take over.
    const looking = Math.abs(pitch) > .08;
    if (looking) {
      const reach = 12 * Math.cos(pitch);
      focus.set(p[0] + Math.sin(yaw) * reach, p[1] + 1.66 - 12 * Math.sin(pitch), p[2] + Math.cos(yaw) * reach);
    }
    model.body.visible = true;
    model.drive({
      x: p[0], y: p[1], z: p[2], yaw, vx: v[0], vz: v[2],
      grounded: frame.grounded && !frame.dash, levitating: frame.levitating,
      fly: frame.dash ? fly : null, focus: looking ? focus : null,
      circle: 0, kick: 0, pour: false, power: 1, ward: frame.guard, ...pose,
      // Clear a spear's tilt once its throw has ended, including after a rejoin.
      lean: pose.lean ?? UPRIGHT,
    });
    model.update(dt, camera);
  }

  function reset() {
    target = null;
    remaining = age = 0;
    fly.fill(0);
    remote.vel.set(0, 0, 0);
    remote.speed = 0;
    remote.hang = false;
    remote.aloft = null;
    if (model) model.body.visible = false;
  }

  function show(on) {
    enabled = on;
    if (!on) reset();
  }

  return { remote, read, receive, update, drive, show, reset };
}
