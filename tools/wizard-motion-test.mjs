// node tools/wizard-motion-test.mjs [--duel]
// Uses the local wizard and its real animation tracks. No server, GPU or asset writes.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { Matrix4, PerspectiveCamera, Scene, Vector3 } from 'three';

const file = new URL('../public/people/wizard.glb', import.meta.url);
if (!existsSync(file)) {
  console.log('Skipped wizard motion check. See MISSING_ASSETS.md for wizard.glb.');
  process.exit(0);
}
const duel = process.argv.includes('--duel');
globalThis.location = { search: duel ? '' : '?sandbox' };
// GLTFLoader needs a texture decoder even though only the rig is sampled.
globalThis.self = globalThis;
globalThis.ProgressEvent ??= class extends Event {};
globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });
const { loadWizard } = await import('../src/wizard.js');
const scene = new Scene(), eye = new PerspectiveCamera();
const uniforms = { uNow: { value: 0 }, uSun: { value: new Vector3(0, 1, 0) } };
const url = URL.createObjectURL(new Blob([readFileSync(file)]));
const world = {};
const factory = await loadWizard({ air: { uniforms }, scene, world, url }).finally(() => URL.revokeObjectURL(url));

function exercise(hz, duration, drive, inspect) {
  const w = factory.make();
  for (let i = -hz; i <= Math.round(duration * hz); ++i) {
    const t = i / hz;
    uniforms.uNow.value = t + 1;
    w.drive(i < 0 ? {} : drive(t));
    w.update(1 / hz, eye);
    if (i >= 0) inspect(w, t, i);
  }
  scene.remove(w.body);
}

if (duel) {
  // Classic fire launches from this crystal. Check several possible release
  // frames against the original motion before the sandbox changes.
  const expected = new Map([
    [15, [-.0573, 1.7336, -.0333]],
    [30, [-.6103, 1.7181, .4249]],
    [62, [-.1559, 1.5865, -.5770]],
    [81, [-.3453, 1.6577, .3001]],
  ]);
  exercise(60, 1.4, t => ({ circle: t > .25 ? .08 + .8 * Math.min(1, (t - .25) / 1.1) : 0 }), (w, t, i) => {
    if (!expected.has(i)) return;
    const origin = w.held.heart(new Vector3());
    assert(origin.distanceTo(new Vector3(...expected.get(i))) < .005, 'Duel launch origin changed at ' + t);
    expected.delete(i);
  });
  assert.equal(expected.size, 0);
  console.log('Duel launch origins passed.');
} else {
  for (const hz of [30, 60, 120]) {
    // exercise() starts with one second of idle. He should bring the rear
    // foot in only after three quiet seconds and keep the front one down.
    for (const walking of [true, false]) {
      let planted, head, previousHip;
      exercise(hz, 4.35, t => {
        if (t < 4) return {};
        return walking ? { vz: 1.617 * (1 - Math.exp(-11 * (t - 4 + 1 / hz))) } : { circle: .35 };
      }, (w, t) => {
        const at = key => w.bones[key].getWorldPosition(new Vector3());
        const hip = at('Hips').y;
        if (!t) planted = at('LeftToeBase');
        if (t <= 1.9) assert(hip < .83, 'Left the alert stance too early');
        if (t < 4) assert(at('LeftToeBase').distanceTo(planted) < .065, 'Lead boot slid during rest');
        if (t >= 3 && t < 4) {
          assert(hip > .84 && at('RightToeBase').z > 0, 'Did not stand up after resting');
          head = at('Head').y;
        }
        if (t === 4) {
          assert(Math.abs(at('Head').y - head) * hz < 1.35, 'Head snapped down on waking');
          assert(Math.abs(hip - previousHip) * hz < 1.05, 'Hips snapped down on waking');
          if (!walking) assert.equal(w.got.spell, 'gather', 'Rest delayed the charge');
        }
        if (t === 4.2) {
          assert(hip < .84, 'Still resting during an action');
          if (walking) assert(at('LeftToeBase').z > .32, 'Walk resumed on the wrong foot');
        }
        previousHip = hip;
      });
    }
    // Walker keeps the same facing when he immediately backpedals.
    // Track horizontal boot speed through the zero crossing, in world space.
    for (const turn of [1.8, 2.4]) {
      let vz = 0, z = 0;
      const last = [new Vector3(), new Vector3()];
      exercise(hz, turn + .45, t => {
        vz += ((t < turn ? 4.2 : -4.2) - vz) * (1 - Math.exp(-11 / hz));
        z += vz / hz;
        return { vz };
      }, (w, t) => {
        for (const [i, toe] of [w.bones.LeftToeBase, w.bones.RightToeBase].entries()) {
          const p = toe.getWorldPosition(new Vector3());
          p.z += z;
          if (t >= turn) {
            const speed = Math.hypot(p.x - last[i].x, p.z - last[i].z) * hz;
            assert(speed < 18, 'Boot snapped during reversal at ' + hz + ' Hz');
            assert(p.y > -.1, 'Boot sank too far on reversing');
          }
          last[i].copy(p);
        }
      });
    }
    for (const hold of [.1, .35, 3.2]) {
      let last, peak = 0, travel = 0;
      exercise(hz, hold + .8, t => {
        const time = hold === .1 ? t % .43 : t;
        return {
          circle: time < hold ? .35 + .65 * Math.min(1, Math.max(0, (time - .25) / 1.1)) : 0,
          kick: time < hold ? 0 : Math.max(0, 1 - (time - hold) * 5),
        };
      }, (w, t) => {
        const hands = [w.bones.RightHand, w.bones.LeftHand].map(b => b.getWorldPosition(new Vector3()));
        if (last) {
          const d = Math.max(...hands.map((hand, j) => hand.distanceTo(last[j])));
          if (t > 2 && t <= 3) travel += d;
          peak = Math.max(peak, d * hz);
        }
        last = hands;
      });
      assert(peak < 21, 'Hand snapped on a ' + hold + ' s cast at ' + hz + ' Hz');
      if (hold > 3) assert(travel > .01 && travel < .2, 'Full charge should breathe gently');
    }
    exercise(hz, 1.3, t => ({ grounded: t >= 1 }), (w, t) => {
      assert(w.bones.Hips.getWorldPosition(new Vector3()).y < .98, 'Jump root added a second lift');
      if (t === .5) assert(w.bones.LeftLeg.getWorldPosition(new Vector3()).y > .9, 'Normal jump lost knee tuck');
    });
    for (const spear of [true, false]) {
      let last, drift = 0;
      const dir = new Vector3(0, -.4, 1).normalize();
      exercise(hz, 3.4, t => ({
        grounded: t >= 3, levitating: t < 2.4, circle: !spear && t < 2.4 ? 1 : 0,
        hurl: spear && t < 2.4 ? { dir, thrust: Math.min(1, Math.max(0, (t - 1.8) * 2)) } : null,
      }), (w, t) => {
        const pos = bone => w.bones[bone].getWorldPosition(new Vector3());
        const l = pos('LeftToeBase'), r = pos('RightToeBase');
        if (t >= .65 && t <= 1.7) {
          assert(Math.hypot(l.x - r.x, l.z - r.z) < .85, 'Legs split during hover');
          assert(pos('LeftLeg').y < pos('Hips').y - .2, 'Lead knee stuck in jump pose during hover');
          if (last) drift += last.distanceTo(l);
          last = l;
        }
        if (t > 3.25) assert(Math.max(Math.abs(l.y), Math.abs(r.y)) < .06, 'Boots failed to settle after landing');
      });
      assert(drift > .025 && drift < .3, 'Suspended legs should drift gently');
    }
  }

  // Follow the same deformed boot vertices through contact. An ankle can
  // clear the road even while the end of that boot sweeps under it.
  // Stop on different parts of the gait. Braking as the front foot lands
  // must not lift the other boot clear of the road as well.
  for (const [pace, stop] of [[1.617, 2.2], [4.2, 2.2], [1.617, 2.4], [4.2, 2]]) {
    const vertices = [], point = new Vector3();
    let vz = 0, z = 0, deepest = 0, scuff = 0, support = 0, hover = 0;
    const y = 5.7;
    exercise(60, stop === 2.2 ? 7.8 : stop + .45, t => {
      const target = t < stop || t >= 7.2 ? pace : 0;
      vz += (target - vz) * (1 - Math.exp(-11 / 60));
      z += vz / 60;
      return { x: 0, y, z, vz };
    }, (w, t) => {
      if (t === 0) w.figure.traverse(mesh => {
        if (!mesh.isSkinnedMesh) return;
        const { skinIndex, skinWeight } = mesh.geometry.attributes;
        const boot = mesh.skeleton.bones.map(b => /Foot|Toe/.test(b.name));
        for (let i = 0; i < skinIndex.count; i++) {
          let weight = 0;
          for (let k = 0; k < 4; k++) {
            if (boot[skinIndex.getComponent(i, k)]) weight += skinWeight.getComponent(i, k);
          }
          if (weight >= .5) vertices.push({ mesh, i, on: false, from: new Vector3() });
        }
      });
      const steady = t >= .65 && t < stop;
      let low = Infinity;
      for (const v of vertices) {
        v.mesh.getVertexPosition(v.i, point).applyMatrix4(v.mesh.matrixWorld);
        low = Math.min(low, point.y - y);
        if (!steady || point.y > y + .01) v.on = false;
        else if (!v.on) { v.on = true; v.from.copy(point); }
        else scuff = Math.max(scuff, Math.hypot(point.x - v.from.x, point.z - v.from.z));
      }
      if (steady && low < .015) support++;
      if (t > stop && t < stop + .35 && vz < .8) hover = Math.max(hover, low);
      if (t < stop + .45 || t >= 7.2) deepest = Math.max(deepest, -low);
    });
    assert(hover < .023, 'Both boots hovered ' + hover + ' m while stopping at ' + stop + ' s');
    assert(support > 50, 'Boots lost contact with the road at ' + pace + ' m/s');
    assert(deepest < .026, 'Boot sank ' + deepest + ' m through the road at ' + pace + ' m/s');
    assert(scuff < .28, 'Sole scraped along the road for ' + scuff + ' m at ' + pace + ' m/s');
  }

  function collectBoots(w, boots) {
    w.figure.traverse(mesh => {
      if (!mesh.isSkinnedMesh) return;
      const { skinIndex, skinWeight } = mesh.geometry.attributes;
      for (let i = 0; i < skinIndex.count; ++i) for (let k = 0; k < 4; ++k) {
        if (skinWeight.getComponent(i, k) < .5) continue;
        const bone = mesh.skeleton.bones[skinIndex.getComponent(i, k)].name;
        if (/Foot|Toe/.test(bone)) boots[/Left/.test(bone) ? 0 : 1].push([mesh, i]);
      }
    });
  }

  // Nadir holds a staggered stance, coils for the last part of its three
  // second charge and launches. Compare against the same upper-body take
  // without the Nadir glow that enables the planted stance.
  const reference = [];
  for (const slope of [null, 0, -.18]) {
    const y = 2.3, yaw = Math.atan2(50, 22), point = new Vector3(), toes = [], boots = [[], []];
    world.ground = (x, z) => y + (slope ?? 0) * x;
    exercise(60, 3.5, t => {
      const age = t - .2, up = age > 3;
      const smooth = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
      return {
        x: 0, y, z: 0, yaw, grounded: !up, levitating: up,
        circle: age <= 0 ? 0 : up ? .545 : .3 + .7 * smooth(age / 2.25),
        crouch: up ? 0 : smooth((age - 2.4) / .48),
        charge: slope === null || age < 0 ? 0 : 1.2,
        kick: up ? Math.max(0, 1.7 - 4.25 * (age - 3)) : 0,
      };
    }, (w, t, frame) => {
      const at = name => w.bones[name].getWorldPosition(new Vector3());
      const pose = ['Hips', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftHand', 'RightHand'].map(at);
      pose.push(w.held.heart(new Vector3()));
      if (t > 3.2) pose.push(at('LeftLeg'), at('RightLeg'), at('LeftFoot'), at('RightFoot'));
      if (slope === null) { reference[frame] = pose; return; }
      for (const [i, p] of pose.entries()) assert(p.distanceTo(reference[frame][i]) < .0001, 'Nadir affected the upper body or launch');
      if (t < 2.4 || t > 3.2) return;
      if (!boots[0].length) collectBoots(w, boots);
      for (const [k, side] of ['Left', 'Right'].entries()) {
        const toe = at(side + 'ToeBase');
        toes[k] ??= toe;
        assert(Math.hypot(toe.x - toes[k].x, toe.z - toes[k].z) < .025, side + ' boot moved during Nadir');
        let low = Infinity;
        for (const [mesh, i] of boots[k]) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          low = Math.min(low, point.y - world.ground(point.x, point.z));
        }
        assert(Math.abs(low) < .025, side + ' boot lost contact during Nadir by ' + low + ' m');
      }
    });
  }
  delete world.ground;

  // Rift points the legs *after* update(). Reproduce the full-weight
  // leg directions at the bridge strain and the final impact at two headings.
  for (const [max, yaw] of [[.58, 0], [.67, 165 * Math.PI / 180]]) {
    const y = 3, boots = [[], []], p = new Vector3();
    const strain = t => max * Math.min(1, t / .4);
    exercise(30, .8, t => ({ x: 0, y, z: 0, yaw, grounded: true, crouch: strain(t) }), (w, t) => {
      const c = strain(t);
      const at = name => w.bones[name].getWorldPosition(new Vector3());
      w.prepareRift?.();
      w.body.updateMatrixWorld(true);
      for (const side of ['Left', 'Right']) {
        const point = (start, end, x, y, z) => {
          const b = w.bones[side + start], q = b.quaternion.clone();
          const d = at(side + end).sub(at(side + start)).normalize();
          const target = new Vector3(side === 'Left' ? x : -x, y, z).applyAxisAngle(new Vector3(0, 1, 0), yaw).normalize();
          const world = b.getWorldQuaternion(q.clone()), inv = b.parent.getWorldQuaternion(q.clone()).invert();
          b.quaternion.copy(q.setFromUnitVectors(d, target).multiply(world).premultiply(inv));
          b.updateWorldMatrix(false, true);
        };
        point('UpLeg', 'Leg', .47 + .23 * c, -.93 + .26 * c, .18 + .96 * c);
        point('Leg', 'Foot', .31 - .14 * c, -1 + .26 * c, -.19 - .91 * c);
      }
      const anchors = () => [at('Hips'), at('Head'), at('LeftHand'), at('RightHand'), w.held.heart(new Vector3())];
      const before = anchors();
      w.braceRift?.(1);
      for (const [k, p] of anchors().entries()) assert(p.distanceTo(before[k]) < .0001, 'Rift moved a casting anchor');
      if (t < .4) return;
      if (!boots[0].length) collectBoots(w, boots);
      for (const [k, side] of ['Left', 'Right'].entries()) {
        let low = Infinity;
        for (const [mesh, i] of boots[k]) low = Math.min(low, mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).y - y);
        assert(Math.abs(low) < .02, side + ' boot lost contact during Rift by ' + low + ' m');
      }
    });
  }

  // Conservative staff envelope in its own frame, checked against a subset
  // of the actual deformed vertices to catch the crook striking his head.
  const meshes = [], local = new Matrix4(), point = new Vector3();
  let clearance = Infinity;
  const checkHead = w => {
    if (!meshes.length) w.figure.traverse(o => {
      if (!o.isSkinnedMesh) return;
      const { skinIndex, skinWeight } = o.geometry.attributes;
      const indices = [];
      for (let j = 0; j < skinIndex.count; j += 13) {
        for (let k = 0; k < 4; k++) {
          if (skinWeight.getComponent(j, k) <= .1) continue;
          if (/Head|Neck/.test(o.skeleton.bones[skinIndex.getComponent(j, k)].name)) {
            indices.push(j);
            break;
          }
        }
      }
      meshes.push({ o, indices });
    });
    for (const { o, indices } of meshes) {
      local.copy(w.held.group.matrixWorld).invert().multiply(o.matrixWorld);
      for (const j of indices) {
        const { x, y, z } = o.getVertexPosition(j, point).applyMatrix4(local);
        const shaft = Math.hypot(x, z, y - Math.min(0, Math.max(-1.26, y))) - .05;
        const crook = Math.hypot(x, z, y - Math.min(.30, Math.max(0, y))) - .10;
        clearance = Math.min(clearance, shaft, crook);
      }
    }
  };
  exercise(60, 5, t => ({ vz: t > 1 && t < 4 ? 4.2 * .385 : 0 }), checkHead);
  assert(Number.isFinite(clearance) && clearance > 0, 'Staff intersects his head during walk or idle');

  // Smite's javelin leaves at thrust .5. Track the wooden shaft as the
  // arm comes down after release using the wind, follow and tilt of smite.js.
  meshes.length = 0;
  clearance = Infinity;
  const dir = new Vector3(-.11, -.4, .91).normalize();
  let tilt = 0;
  exercise(60, 3.5, t => {
    const s = t - 2.32;
    const thrust = s < .42 ? Math.max(0, .5 * s / .42) : Math.min(1, .5 + .5 * (s - .42) / .55);
    const tip = thrust < .25 ? -.12 - 1.2 * thrust : thrust < .5 ? -.42 + 2.48 * (thrust - .25)
      : thrust < .75 ? .2 + 3 * (thrust - .5) : .95 - .8 * (thrust - .75);
    tilt += (tip - tilt) * (s < 0 ? 5 : 16) / 60;
    return {
      grounded: false, levitating: s < .7, circle: s < 0 ? .5 : 0,
      kick: s < .42 ? 0 : Math.max(0, 1.7 - 5 * (s - .42)), lean: [tilt, 0], hurl: { dir, thrust },
    };
  }, (w, t) => {
    if (t >= 2.74) checkHead(w);
  });
  assert(Number.isFinite(clearance) && clearance > 0, 'Staff intersects his head during Smite follow-through');
  console.log('Sandbox casts, jumps, levitation, rest, walking grip and Smite passed. Smite clearance', clearance.toFixed(3), 'm');
}
