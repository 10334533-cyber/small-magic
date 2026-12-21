import { Color, Group, PerspectiveCamera, Vector3 } from 'three';
import { createBeam } from '../beam.js';
import { createBlast } from '../blast.js';
import { createPurple } from '../purple.js';
import { createRed } from '../red.js';
import { createSpells, SPELLS } from '../spells.js';
import { createVermilion } from '../vermilion.js';
import { createZenith } from '../zenith.js';
import { friendKit } from './mode.js';

// Each staff writes its own uniforms. Borrow slots in the existing world
// shaders only while drawing, so neither simulation sees the other's writes.
function friendLights(scene, air, world) {
  const local = air.uniforms, remote = { ...local };
  const writable = ['uLamp', 'uLampCol', 'uLampOn', 'uPush', 'uGust', 'uGustDir', 'uGustTail', 'uShock',
    'uSeal', 'uSealCol', 'uSealSides', 'uSealWritten', 'uPurpleHeat', 'uPurpleCut', 'uPurpleSky'];
  for (const name of writable) {
    const v = local[name].value;
    remote[name] = { value: Array.isArray(v) ? v.map(x => x.clone()) : v.clone?.() ?? v };
  }
  const weatherDir = new Vector3(), front = new Vector3();
  function weather(dir, amount, swell, hit, clock) {
    weatherDir.copy(dir);
    remote.uPurpleSky.value.set(dir.x, dir.y, dir.z, amount);
    front.set(swell, hit, clock);
  }
  const saved = [];
  function borrow(obj, key, value) {
    saved.push(obj, key, obj[key]);
    obj[key] = value;
  }
  function show(name) { borrow(local[name], 'value', remote[name].value); }
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  let sky = false, savedSky = 0, enabled = false;
  function compose(...args) {
    before.apply(this, args);
    if (!enabled) return;
    const colours = local.uLampCol.value;
    for (let i = 0; i < 2; i++) {
      const col = remote.uLampCol.value[i];
      if (col.lengthSq() < .00001) continue;
      let dim = 0;
      for (let j = 1; j < colours.length; j++) if (colours[j].lengthSq() < colours[dim].lengthSq()) dim = j;
      if (col.lengthSq() <= colours[dim].lengthSq()) continue;
      borrow(colours, dim, col);
      borrow(local.uLamp.value, dim, remote.uLamp.value[i]);
      if (!local.uLampOn.value) borrow(local.uLampOn, 'value', 1);
    }
    if (remote.uSeal.value.w > .002) {
      const i = local.uRing.value.findLastIndex(v => v.w <= .002);
      if (i >= 0) {
        borrow(local.uRing.value, i, remote.uSeal.value);
        borrow(local.uRingCol.value, i, remote.uSealCol.value);
        borrow(local.uRingSides.value, i, remote.uSealSides.value);
      }
    }
    for (let i = 1; i <= 2; i++) {
      if (Math.abs(remote.uPush.value[i].w) > Math.abs(local.uPush.value[i].w)) borrow(local.uPush.value, i, remote.uPush.value[i]);
    }
    if (remote.uGust.value.w > local.uGust.value.w) { show('uGust'); show('uGustDir'); show('uGustTail'); }
    if (remote.uShock.value.w > local.uShock.value.w) show('uShock');
    if (remote.uPurpleHeat.value.x > local.uPurpleHeat.value.x) { show('uPurpleHeat'); show('uPurpleCut'); }
    if (remote.uPurpleSky.value.w && !local.uPurpleSky.value.w) {
      sky = true;
      savedSky = remote.uPurpleSky.value.w;
      show('uPurpleSky');
      world.purpleWeather?.(weatherDir, remote.uPurpleSky.value.w, front.x, front.y, front.z);
    }
  }
  function restore() {
    if (sky) {
      world.purpleWeather?.(weatherDir, 0, 0, 0, 0);
      remote.uPurpleSky.value.w = savedSky;
      sky = false;
    }
    while (saved.length) {
      const value = saved.pop(), key = saved.pop();
      saved.pop()[key] = value;
    }
  }
  function finish(...args) {
    restore();
    after.apply(this, args);
  }
  scene.onBeforeRender = compose;
  scene.onAfterRender = finish;
  function reset() {
    restore();
    enabled = false;
    remote.uPurpleHeat.value.x = remote.uPurpleSky.value.w = remote.uShock.value.w = 0;
  }
  reset();
  return {
    air: { ...air, uniforms: remote }, weather, reset,
    enable() { enabled = true; },
    dispose() {
      reset();
      if (scene.onBeforeRender === compose) scene.onBeforeRender = before;
      if (scene.onAfterRender === finish) scene.onAfterRender = after;
    },
  };
}

export function createFriendCaster({ scene, world, air, fx, fire, ruin, hole, twister, sound, model, walker, camera }) {
  const group = new Group(), eye = new PerspectiveCamera(), tip = new Vector3();
  group.name = 'Friend spells';
  scene.add(group);
  const lights = friendLights(scene, air, world);
  const heard = sound?.friendCue?.() ?? ((what, o) => sound?.cue(what, o));
  const env = { scene: group, world, air: lights.air, fx, ruin, fire, heard };
  const beam = createBeam(env.air);
  group.add(beam.mesh);
  const blast = createBlast(env);
  blast.onImpact = p => heard('friendExplosion', { p });
  const zenith = createZenith(env), vermilion = createVermilion(env);
  // Red uses the camera for billboards. Purple also uses it for targeting
  // and terrain damage, so give it the sender's eye and a separate viewer.
  const red = createRed({ ...env, camera });
  const purpleWorld = Object.create(world);
  purpleWorld.purpleWeather = lights.weather;
  const purple = createPurple({ ...env, world: purpleWorld, camera: eye, viewer: camera });
  const pose = { colour: new Color(), power: 1, circle: 0, kick: 0, pour: false };
  const staff = {
    tip(_, out) { return out.copy(tip); },
    cast(colour, power, circle, kick) {
      pose.colour.copy(colour);
      pose.power = power;
      pose.pour = !!spells.cast.pour;
      pose.circle = pose.pour ? 0 : circle;
      pose.kick = pose.pour ? 0 : kick;
    },
  };
  const palette = new Map(friendKit.map(key => [key, SPELLS.findIndex(s => s.key === key)]));
  const spells = createSpells({ ...env, staff, beam, blast, zenith, vermilion, red, purple, hole, twister,
    camera: eye, viewer: camera, walker, carried: [...palette.values()], only: true, remote: true });
  spells.hear = heard;
  spells.cast.from = walker.feet;

  let connected = false, pending = false, disposed = false;
  function aim(frame) {
    walker.feet.fromArray(frame.p);
    walker.yaw = frame.y;
    walker.pitch = frame.pitch;
    eye.position.fromArray(frame.eye);
    eye.quaternion.fromArray(frame.q).normalize();
    if (frame.tip) tip.fromArray(frame.tip);
    else if (model) model.held.heart(tip);
    else tip.copy(eye.position);
  }
  function select(key) {
    const index = palette.get(key);
    if (!(index >= 0)) return false;
    if (index !== spells.selected) spells.select(index, false);
    return true;
  }
  function advance(dt) {
    vermilion.update(dt, dt, camera.position);
    spells.update(dt, dt);
    lights.enable();
    pending = false;
  }
  // Reliable edges own the trigger, including the first press after a
  // reconnect. The avatar's last pose can still predate a world reset.
  function event(action, key, frame) {
    if (disposed) return;
    if (action === 'cancel') {
      spells.release(true);
      spells.broken(0);
      pending = false;
      return;
    }
    if (!palette.has(key) || !frame) return;
    // Two edges can arrive between draws. Give each edge one simulation
    // sample so a quick flick or bolt does not vanish at low frame rates.
    if (pending) advance(1 / 120);
    aim(frame);
    connected = true;
    if (!select(key)) return;
    if (action === 'press') spells.press();
    else if (action === 'select') {
      if (!frame.down) spells.release();
      return;
    }
    else if (action === 'release') spells.release();
    else return;
    pending = true;
  }
  function tick(dt, frame) {
    if (disposed || !frame) return;
    if (!connected) {
      if (!select(frame.hand)) return;
      connected = true;
    }
    if (!pending) aim(frame);
    advance(dt);
  }
  function reset() {
    connected = pending = false;
    spells.reset();
    spells.rested();
    lights.reset();
    Object.assign(pose, { power: 1, circle: 0, kick: 0, pour: false });
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    lights.dispose();
    purple.dispose();
    group.removeFromParent();
    const resources = new Set();
    group.traverse(o => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) resources.add(m);
    });
    for (const resource of resources) resource.dispose();
  }
  const controllers = { purple, red, zenith, explosion: blast };
  return {
    tick, event, reset, dispose, spells, red, purple, blast, zenith, vermilion,
    get pose() { return pose; },
    get frost() { return spells.cast.pour === 'frost' ? spells.cast : null; },
    get active() {
      if (!connected) return null;
      const selected = SPELLS[spells.selected].key;
      if (spells.triggerHeld || spells.cast.pour || (controllers[selected] && controllers[selected].phase !== 'idle')) return selected;
      if (vermilion.count) return 'vermilion';
      if (spells.busy) return spells.bolts.length ? 'fire' : 'wind';
      for (const [key, spell] of Object.entries(controllers)) if (spell.phase !== 'idle') return key;
      return null;
    },
  };
}
