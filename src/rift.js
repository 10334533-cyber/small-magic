import { mapDistance, walkFloor, cameraFloor } from './spell-world.js';
import {createPlanner} from './rift-planner.js';
import { slides } from './rift-light.js';
import { fracture } from './rift-fracture.js';
import { field } from './rift-field.js';
import * as T from 'three';
import { createHeld, GRIP } from './staff.js';
const V = () => new T.Vector3(),
  Q = () => new T.Quaternion(),
  S = (a, b, t) => T.MathUtils.smoothstep(t, a, b);
const bell = (x, w) => Math.exp(-(x * x) / (w * w));
export function createRift({ world, scene, air, camera, me, walker, ruin, fx, drill, heard, replica = false }) {
  const planner = createPlanner(world,ruin);
  const show = field(scene, world, () => air.uniforms.uRiftPhase.value.z);
  let river = null,
    riverDue = 0,
    slide = 0;
  let source,
    plan,
    fronts = 0,
    prepared = 0,
    strips = 0,
    marked = false,
    spring = 0,
    nextVoice = 0;
  const U = air.uniforms,
    fold = U.uFold.value,
    pos = V(),
    front = V(),
    right = V(),
    plant = V(),
    dest = V(),
    look = V();
  const banks = fracture(scene, world, U);
  const staff = createHeld({ air, atlas: world.atlas });
  scene.add(staff.group);
  staff.group.visible = false;
  const hands = [V(), V()],
    up = new T.Vector3(0, 1, 0);
  let warming = false;
  let t = 0,
    age = -1,
    queued = false,
    active = false,
    strength = 0,
    lock = 0,
    shake = 0;
  const at = (x, y, z) => pos.clone().addScaledVector(right, x).addScaledVector(front, z).addScaledVector(up, y);
  let targetYaw = 0,
    targetLean = 0,
    lean = 0,
    dirty = false;
  function steer(dx, dy, dt) {
    if (!active || t < 1.42 || queued || age >= 0) return;
    targetYaw -= dx * 0.78;
    targetLean = T.MathUtils.clamp(targetLean - dy * 1.6, -1, 1);
    const k = 1 - Math.exp(-dt * 13);
    lean += (targetLean - lean) * k;
    const step = T.MathUtils.clamp((targetYaw - walker.yaw) * k, -dt * 1.5, dt * 1.5);
    if (Math.abs(step) < 0.00001) return;
    walker.yaw += step;
    orient();
  }
  function orient() {
    front.set(Math.sin(walker.yaw), 0, Math.cos(walker.yaw));
    right.set(-front.z, 0, front.x);
    U.uAxis.value.set(pos.x, pos.z, front.x, front.z);
    show.turn(front);
    // Capture the final visible direction on release. Never recut the map during aim.
    dirty = true;
    plan = null;
  }
  function start() {
    targetYaw = walker.yaw;
    targetLean = lean = 0;
    dirty = false;
    banks.clear();
    t = 0;
    age = -1;
    active = true;
    queued = false;
    pos.copy(walker.feet);
    front.set(Math.sin(walker.yaw), 0, Math.cos(walker.yaw));
    right.set(-front.z, 0, front.x);
    U.uAxis.value.set(pos.x, pos.z, front.x, front.z);
    plant.copy(at(0.735, 0, 0.24));
    plant.y = walkFloor(world, plant.x, plant.z, pos.y) + 1.22;
    slide = 0;
    fronts = prepared = strips = 0;
    marked = false;
    nextVoice = 4.82;
    plan = world.planFault(pos, front, planner);
    show.begin(pos, front, plant);
    heard('riftPlant');
  }
  function clear(finished = false) {
    planner.cancel();
    source = plan = null;
    const wasActive = active;
    active = false;
    age = -1;
    t = 0;
    lock = 0;
    strength = 0;
    shake = 0;
    fold.set(0, 0, 0, 0);
    U.uRiftPhase.value.set(0, 0, 0, 0);
    U.uClash.value = U.uLoose.value = 0;
    staff.group.visible = false;
    if (me) me.held.group.visible = true;
    show.clear();
    if (finished === true) banks.finish();
    else banks.clear();
    if (wasActive) heard('riftStop');
  }
  function update(dt, down) {
    if (river) {
      if (!U.uRiftCount.value) {
        heard('riftDry');
        river = null;
      } else if ((riverDue -= dt) <= 0) {
        heard('riftRiver', river);
        riverDue = 0.09;
      }
    }
    if (!active) {
      show.settle(dt, U.uRiftCount.value > 0);
      if (!down || !me || !walker.grounded) return;
      start();
    }
    t += dt;
    if (replica && age < 0 && !queued && Math.abs(front.x - Math.sin(walker.yaw)) + Math.abs(front.z - Math.cos(walker.yaw)) > 1e-6) orient();
    if (dirty && (!down || queued)) {
      plan = world.planFault(pos, front, planner);
      dirty = false;
    }
    plan?.work(age >= 0 ? 32 : 6, age);
    if (!down) queued = true;
    if (age < 0 && queued && t >= 5.1) {
      age = 0;
      heard('riftBreak');
    }
    if (age >= 0) age += dt;
    else if (t >= nextVoice) {
      heard('riftStrain');
      nextVoice += 1.86;
    }
    // Keep both faces pitched through contact, then let gravity take over.
    // Suspend the approaching banks on the intake, then spend the saved
    // travel in the final 100ms. Keep contact on the original audio clock.
    const motion = age < 0.435 || age >= 0.68 ? age : 0.435 + 0.245 * S(0.574, 0.68, age);
    const drive = Math.max(0, Math.min(1, (motion - 0.16) / 0.52));
    const pulse = Math.sin((t - 4.82) * 3.378);
    const strain = (0.026 * pulse + 0.009 * Math.sin(t * 12.5)) * S(2, 4, t);
    // Separate travel from tilt. Releasing the hinge must never reopen the gap.
    const close = drive * drive * (2 - drive);
    U.uClash.value = 0.86 * close - 0.094 * S(0, 0.18, age) + strain * (1 - close);
    U.uLoose.value = S(0.63, 0.91, age);
    const fall = (1 + 0.052 * S(0, 0.2, age) - 0.46 * close) * (1 - S(0.69, 1.42, age));
    const l = S(1.78, 4.48, t),
      r = S(2.18, 4.88, t);
    strength = l * fall;
    U.uRiftPhase.value.set(
      S(2.15, 4.88, t) * (1 - S(0.32, 0.77, motion)),
      S(2.37, 4.92, t) * (1 - S(1.16, 5.26, age)),
      age > 1.1 && age < 6.52 ? (age - 1.1) * 28 : 0,
      age < 0 ? t : t - age + Math.min(0.42, age),
    );
    const bias = lean * (1 - S(0.05, 0.68, age));
    fold.set((1.13 + strain + 0.19 * bias) * strength, (0.66 - strain - 0.36 * bias) * r * fall, pos.y, strength);
    lock = S(0, 0.59, t) * (1 - S(4.85, 6.05, age));
    shake =
      0.213 * bell(t - 0.465, 0.071) +
      0.049 * bell(t - 1.52, 0.12) +
      0.033 * strength +
      0.036 * strength * Math.max(0, pulse) ** 6;
    shake += 0.244 * bell(age - 0.84, 0.093) + 0.054 * bell(age - 1.21, 0.51);
    // Wake sleeping structures as the banks accelerate. No joints break until contact.
    while (prepared < 9 && age >= 0.17 + 0.05 * prepared) {
      ruin?.wakeBank?.(pos, front, 13 + prepared * 11);
      prepared++;
    }
    banks.step(dt, t - age + motion, motion, pos, front, fold);
    while (fronts < banks.count) {
      if (!fronts) {
        heard('riftContact');
        source = ruin?.bankSnapshot?.(pos, front, planner);
        world.fault(plan, pos, front);
        api.onContact?.(pos, front);
        spring = plan.spring - pos.y;
        plan = null;
        world.tellDug(1, 2, true);

        river = at(-5, -8, 30);
        riverDue = 1.72;
        if (drill && drill.at.distanceTo(pos) < 65) drill.repel(front.clone(), 1);
      }
      const z = 13 + fronts * 11;

      for (const s of [-1, 1]) {
        const p = at(s * Math.min(z * 0.94, 32), 0, z);
        if (world.bounds ? mapDistance(world, p.x, p.z) < 4 : Math.hypot(p.x, p.z) > 124) continue;

        ruin?.heave(p.x, p.z, 10, { sods: 9, clods: 18, power: 2.2, up: 1.84 });
      }
      fronts++;
    }

    // Allow catch-up but keep an expensive strip from pulling several more
    // into the same frame. Bound any delay to the contact wave.
    const deadline = performance.now() + 2;
    while (strips < 3 * banks.count && age >= 0.68 + strips * (0.052 / 3)) {
      const lo = strips ? 7.5 + strips * (11 / 3) : 5;
      const hi = 7.5 + (strips + 1) * (11 / 3);
      ruin?.crushBank?.(pos, front, lo, hi, source, banks.power(Math.floor(strips / 3)), strips);
      strips++;
      if (age < 0.73 + strips * (0.052 / 3) && performance.now() >= deadline) break;
    }
    if (!marked && age >= 0.85) {
      show.mark(spring);
      marked = true;
    }
    if (slide < slides.length && age > slides[slide][0]) {
      const p = at(slides[slide][1] * 11, 0, slides[slide][2]);
      heard('riftSlip', p);
      slide++;
    }
    // Let the wave hang at full extension before the avalanche overtakes it.
    const hang = 0.265 * S(0.84, 1.31, age) * (1 - S(2.06, 4.5, age));
    show.update(t - age + motion - hang, strength, age < 0 ? -1 : Math.max(0, motion - 0.22 - hang), true);
    if (age > 10.7) clear(true);
  }
  function frame(shakeScale) {
    if (!active || lock <= 0) return;
    const wide = S(1.85, 4.6, t),
      back = 3.12 + 2.7 * wide;
    dest.copy(at(0, 1.6 + wide * 0.8, -back));
    dest.y = Math.max(dest.y, cameraFloor(world, dest.x, dest.z) + 0.35);
    look.copy(at(0, 1.95 + wide * 1.79, 2));
    const breath = effort();
    dest.addScaledVector(front, 0.68 * breath);
    dest.addScaledVector(right, 0.38 * breath);
    dest.y -= 0.54 * breath;
    look.y -= 0.58 * breath;
    const strike = bell(t - 0.47, 0.1);
    dest.y -= 0.24 * strike;
    dest.addScaledVector(right, -0.54 * bell(t - 0.43, 0.49));
    look.addScaledVector(right, 0.44 * bell(t - 0.42, 0.52));
    look.y -= 0.56 * strike + 0.18 * bell(t - 0.66, 0.4);
    const survey = S(1.67, 3.47, age);
    const kick = S(0.69, 0.91, age) * (1 - S(0.91, 1.88, age));
    dest.addScaledVector(front, 0.82 * S(0.22, 0.67, age) * (1 - S(0.68, 0.86, age)) - 1.55 * kick);
    dest.y -= 0.86 * kick;
    look.y += 0.71 * kick;
    dest.addScaledVector(front, -survey * 0.43);
    dest.addScaledVector(right, 3.14 * survey);
    dest.y += survey * 5.46;
    look.addScaledVector(front, survey * 20);
    look.y -= survey * 7.66;
    // Compute the cinematic aim from its own eye point, independent of the blend.
    const original = camera.quaternion.clone();
    const eye = camera.position.clone();
    camera.position.copy(dest);
    camera.lookAt(look);
    camera.position.lerp(eye, 1 - lock);
    camera.quaternion.slerp(original, 1 - lock);
    camera.rotateX(shakeScale * shake * 0.11 * Math.sin(66 * t));
    camera.rotateY(shakeScale * shake * 0.073 * Math.sin(92 * t));
    camera.updateMatrixWorld(true);
  }
  const tmp = V(),
    tmp2 = V(),
    rot = Q(),
    inv = Q(),
    initial = Q();
  function point(b, end, dir, w) {
    if (!b || !end) return;
    end.getWorldPosition(tmp);
    b.getWorldPosition(tmp2);
    tmp.sub(tmp2).normalize();
    b.getWorldQuaternion(initial);
    b.parent.getWorldQuaternion(inv).invert();
    rot.setFromUnitVectors(tmp, dir.normalize()).multiply(initial).premultiply(inv);
    b.quaternion.slerp(rot, w);
    b.updateWorldMatrix(false, true);
  }
  function effort() {
    const beat = (t - 4.82) * 3.378;
    return S(1.65, 3.92, t) * (1 - S(0.04, 0.45, age)) * (0.5 + 0.5 * Math.sin(beat + 0.64 * Math.sin(0.59 * beat)));
  }
  function brace() {
    return (
      0.54 * bell(t - 0.495, 0.15) +
      (0.22 + 0.39 * effort()) * S(1.54, 3.8, t) * (1 - S(0.1, 0.44, age)) +
      0.67 * S(0.42, 0.694, age) * (1 - S(0.95, 1.74, age))
    );
  }
  function pose() {
    const bones = me.bones,
      amount = S(0, 0.29, t) * (1 - S(1.36, 2.34, age)),
      lift = S(0.53, 1.38, t),
      close = S(0.31, 0.696, age) - 0.11 * S(0, 0.25, age),
      pull =
        S(1.7, 3.75, t) *
        (1 + 0.085 * Math.sin((t - 4.82) * 3.378) + 0.026 * Math.cos(34 * t)) *
        (1 - 0.42 * S(0, 0.31, age));
    const load = effort(),
      crouch = brace(),
      jerk = bell(age - 0.704, 0.135);
    const raise = S(0.02, 0.31, t) * (1 - S(0.31, 0.425, t)),
      hit = bell(t - 0.485, 0.146);
    const tremor = (0.023 + 0.044 * load) * Math.sin(t * 36) * S(1.72, 3.2, t) * (1 - S(0.09, 0.48, age));
    me.prepareRift?.();
    me.body.updateMatrixWorld(true);
    const torso = (lean, tilt) => up.clone().addScaledVector(front, lean).addScaledVector(right, tilt);
    const lean = 0.48 * hit - 0.22 * raise + 0.14 * pull + 0.73 * load + 0.94 * jerk - 0.25 * bell(age - 0.24, 0.15);
    const twist = 0.39 * hit + 0.19 * raise + 0.23 * load * Math.cos(4 * t) + tremor * 0.44;
    point(bones.Spine, bones.Spine1, torso(lean, twist), amount);
    point(bones.Spine1, bones.Spine2, torso(lean * 1.2, twist), amount);
    point(bones.Neck, bones.Head, torso(lean * 1.34 - 0.15, twist * 0.65), amount);
    for (let j = 0; j < 2; j++) {
      const b = j ? 'Right' : 'Left',
        s = j ? 1 : -1,
        hand = bones[b + 'Hand'];
      const dir = (x, y, z) =>
        right
          .clone()
          .multiplyScalar(s * x)
          .addScaledVector(up, y)
          .addScaledVector(front, z);
      point(
        bones[b + 'UpLeg'],
        bones[b + 'Leg'],
        dir(0.47 + 0.23 * crouch, -0.93 + 0.26 * crouch, 0.18 + 0.96 * crouch),
        amount,
      );
      point(
        bones[b + 'Leg'],
        bones[b + 'Foot'],
        dir(0.31 - 0.14 * crouch, -1 + 0.26 * crouch, -0.19 - 0.91 * crouch),
        amount,
      );
      const h =
        (1 - lift) * (j ? -0.61 + 1.38 * raise - 0.38 * hit : -0.77 + 0.74 * hit) +
        lift * (0.77 - 0.67 * pull - 0.41 * load + s * tremor);
      const flex = load * 0.24 + jerk * 0.36;
      point(
        bones[b + 'Arm'],
        bones[b + 'ForeArm'],
        dir(0.75 + 0.26 * lift - 0.52 * close + flex, h - 0.41 * close, 0.19 + 0.82 * close - 0.32 * load),
        amount,
      );
      point(
        bones[b + 'ForeArm'],
        hand,
        dir(
          0.68 + 0.25 * lift - 2.22 * close - flex,
          (j ? 0.12 + 1.45 * raise - 0.64 * hit : -0.57) * (1 - lift) +
            lift * (1.15 - 0.65 * pull + 0.69 * load + s * tremor),
          0.23 + 0.32 * lift + 0.36 * load,
        ),
        amount,
      );
      point(hand, bones[b + 'HandMiddle1'], dir(0.44 - 0.91 * close, 0.6, 0.68), amount);
      const curl =
        j && t < 0.7 ? 1 - S(0.43, 0.64, t) : S(1.24 + j * 0.1, 1.53 + j * 0.1, t) * (1 - S(0.94, 1.54, age));
      for (const [idx, name] of ['Index', 'Middle', 'Ring', 'Pinky'].entries()) {
        const finger = b + 'Hand' + name;
        for (let k = 1; k <= 3; k++) {
          let theta = curl * (1.2 * k - 0.2);
          point(
            bones[finger + k],
            bones[finger + (k + 1)],
            dir((idx - 1.5) * 0.18, 0.85 * Math.cos(theta), 0.45 * Math.cos(theta) - Math.sin(theta)),
            amount * 0.93,
          );
        }
      }
      hand.getWorldPosition(hands[j]);
      hands[j].addScaledVector(dir(0.44 - 0.91 * close, 0.6, 0.68).normalize(), 0.07);
    }
    me.braceRift?.(amount);
    const orig = me.held.group;
    orig.visible = false;
    staff.group.visible = true;
    orig.getWorldPosition(staff.group.position);
    orig.getWorldQuaternion(staff.group.quaternion);
    orig.getWorldScale(staff.group.scale);
    const weight = S(0.345, 0.428, t) * (1 - S(1.32, 2.13, age));
    // Swing about the grip, then let go at ground contact.
    const pivot = GRIP.clone().multiply(staff.group.scale);
    const gripWorld = pivot.clone().applyQuaternion(staff.group.quaternion).add(staff.group.position);
    const planted = Q().setFromAxisAngle(up, walker.yaw);
    const swing = Q()
      .setFromAxisAngle(right, -0.4 * raise + 0.091 * bell(t - 0.47, 0.05))
      .multiply(planted);
    staff.group.quaternion.slerp(swing, S(0, 0.22, t) * (1 - S(1.32, 2.13, age)));
    staff.group.position.copy(gripWorld).sub(pivot.applyQuaternion(staff.group.quaternion));
    staff.group.position.lerp(plant, weight);
    staff.group.position.y += 0.064 * bell(t - 0.493, 0.033) + 0.29 * bell(age - 1.69, 0.22);
    staff.group.quaternion.slerp(planted, weight * 0.62);
    staff.cast(new T.Color('#cd99ff'), 0.56 + 2.1 * bell(t - 0.428, 0.094), 1 / 60);
    staff.group.updateMatrixWorld(true);
    staff.update(1 / 60, camera, 1);
  }
  function dress() {
    if (active && age < 2.4 && me) pose();
    else if (!warming && me && staff.group.visible) {
      me.held.group.visible = true;
      staff.group.visible = false;
    }
  }
  function draw(post, soft) {
    dress();
    post.riftLens(camera, hands, t, age, active ? (soft ? 0.52 : 1) * S(1.34, 1.43, t) * (1 - S(1.37, 1.5, age)) : 0);
  }
  const api = {
    update,
    steer,
    frame,
    draw,
    dress,
    clear,
    restore: clear,
    warm(on) {
      warming = on;
      staff.group.visible = on;
      if(on)staff.group.position.y=-5000;
      banks.warm(on);
      show.warm(on);
    },
    cancel() {
      if (active && age < 0) clear();
    },
    get jobs() { return planner.jobs; },
    get fov() {
      return (
        lock * (10 * S(1.95, 4.4, t) - 11 * bell(age - 0.65, 0.16) + 9 * bell(age - 0.91, 0.19) - 5 * S(2, 3.4, age))
      );
    },
    get pace() {
      return active && age >= 0 ? 1 - 0.965 * S(0.57, 0.676, age) * (1 - S(1.01, 1.32, age)) : 1;
    },
    get heading() {
      return Math.atan2(front.x, front.z);
    },
    get brace() {
      return active ? brace() : 0;
    },
    get locked() {
      return active && age < 6.05;
    },
    get phase() {
      return !active ? 'idle' : age >= 0 ? 'after' : t < 4.9 ? 'wind' : 'hold';
    },
    get charge() {
      return active && age < 0 ? Math.min(1, t / 4.9) : 0;
    },
    hands,
    fold,
  };
  return api;
}
