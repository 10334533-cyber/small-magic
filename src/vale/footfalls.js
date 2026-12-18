// Sample the local third-person boots once, after the rig has moved.
// The water layer and the sound feed consume the same downstroke this tick.
import { MathUtils, Vector3 } from 'three';

export function createFootfalls(ctx) {
  const feet = [
    { side: -1, ankle: 'LeftFoot', toe: 'LeftToeBase' },
    { side: 1, ankle: 'RightFoot', toe: 'RightToeBase' },
  ];
  const last = new Vector3();
  let previous, moving = false, wet = false, travel = 0;
  let beat = null, cooldown = 0;
  function reset() {
    previous = null;
    moving = wet = false;
    travel = 0;
    beat = null;
  }

  function sample(foot, bones, root, plant, dt, water) {
    foot.splash = false;
    const ankle = bones[foot.ankle]?.matrixWorld?.elements;
    const toe = bones[foot.toe]?.matrixWorld?.elements;
    if (!ankle || !toe) { foot.raised = false; return false; }
    const dx = toe[12] - ankle[12], dz = toe[14] - ankle[14];
    const x = ankle[12] + .43 * dx, z = ankle[14] + .43 * dz;
    // In shin-deep water the toe never clears the surface. Arm on a
    // raised heel, then interpolate the downstroke in the boot's frame.
    const h = ankle[13] - root.y;
    if (!Number.isFinite(h + x + z)) { foot.raised = false; return false; }
    if (!moving) foot.raised = false;
    // Entering a stream halfway through a dry step must not create spray.
    if (!wet || !water) foot.wetLift = false;
    if (h > .165) { foot.raised = true; foot.wetLift = water; }
    const strike = foot.raised && h < foot.h && h <= plant;
    const lastX = foot.x, lastZ = foot.z, lastH = foot.h;
    foot.h = h; foot.x = x; foot.z = z;
    if (!strike) return true;
    foot.raised = false;
    const back = Math.min(1, (plant - h) / (lastH - h));
    const X = x + (lastX - x) * back, Z = z + (lastZ - z) * back;
    const len = Math.hypot(dx, dz);
    if (len < .055 || len > .28 || (X - root.x) ** 2 + (Z - root.z) ** 2 > 1.2) return false;
    beat = foot.side;
    travel = 0;
    if (water && foot.wetLift) {
      foot.splash = true;
      foot.X = X; foot.Z = Z; foot.age = back * dt;
      foot.dx = dx / len; foot.dz = dz / len;
    }
    return true;
  }

  function update(dt, camera) {
    const a = ctx.players?.[0], w = ctx.walker, model = a?.model;
    // Hidden rigs are not advanced in first person. Never read their old pose.
    if (ctx.rewound > 0 || dt < 0 || w?.ghost || w?.aloft != null || a?.hp === 0 ||
        (model?.body?.visible && (model.is?.dead || model.is?.fly || model.is?.levitating))) {
      reset();
      beat = 0;
      return false;
    }
    if (!w || !a?.hp || w !== a.w || !model?.body?.visible || !model.bones ||
        a.id === ctx.hideActor || !w.grounded || dt > .14 ||
        camera.position.distanceToSquared(w.feet) > 16 * 16) {
      reset();
      return false;
    }
    beat = 0;
    const p = w.feet;
    if (previous !== model || last.distanceToSquared(p) > (.09 + 10 * dt) ** 2) {
      reset();
      previous = model;
      last.copy(p);
      beat = 0;
      return false;
    }
    if (!dt) return true;
    const dist2 = (p.x - last.x) ** 2 + (p.z - last.z) ** 2;
    last.copy(p);
    if (!(w.speed > .58 && dist2 > (.28 * dt) ** 2)) {
      moving = wet = false;
      travel = 0;
      return true;
    }
    const depth = ctx.world.waterAt(p.x, p.z) - p.y;
    const water = depth > .015 && depth < .54 && !ctx.world.flooded?.(p.x, p.z);
    const plant = .125 + .018 * MathUtils.smoothstep(w.speed, 2, 3.8);
    travel += Math.sqrt(dist2);
    const left = sample(feet[0], model.bones, p, plant, dt, water);
    const right = sample(feet[1], model.bones, p, plant, dt, water);
    // Missing or frozen rig, or barely moving on the stick. Keep the
    // ordinary camera cadence until the animation gives reliable contacts.
    if (!left || !right || travel > 2.5 || (!water && w.speed < 1.15)) beat = null;
    moving = true;
    wet = water;
    return true;
  }

  // null means use the camera dip. Zero is a tracked frame with no beat.
  // Keep the previous dip phase advancing even when the boots drive sound.
  function consume(dt, walker, dip, landed) {
    const side = beat;
    if (side !== null) beat = 0;
    cooldown = Math.max(0, cooldown - dt);
    if (!walker.grounded || landed) {
      // A landing already plays a pair, the second at +35 ms.
      cooldown = landed ? .16 : 0;
      return false;
    }
    if (walker !== ctx.walker || walker.speed <= .8 || cooldown > 0) return false;
    const step = side ?? dip;
    if (step) cooldown = .12;
    return step;
  }
  return { update, reset, consume, feet, get wet() { return wet; } };
}
