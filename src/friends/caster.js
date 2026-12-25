import { Color, Group, PerspectiveCamera, Vector3 } from 'three';
import { createAir } from '../air.js';
import { createHole } from '../hole.js';
import { createGreatShield } from '../great-shield.js';
import { createBeam } from '../beam.js';
import { createBlast } from '../blast.js';
import { createPurple } from '../purple.js';
import { createRed } from '../red.js';
import { BOSS_SPELLS, createSpells, SPELLS } from '../spells.js';
import { createConstellation } from '../constellation.js';
import { createVermilion } from '../vermilion.js';
import { createZenith } from '../zenith.js';
import { createCleave } from '../cleave.js';
import { createDomain } from '../domain.js';
import { createLodestar } from '../lodestar.js';
import { createNadir } from '../nadir.js';
import { createRift } from '../rift.js';
import { createFields } from './fields.js';
import { createSky } from './sky.js';
import { createStars } from './stars.js';
import { friendKit } from './mode.js';

// Install one hook pair for the scene. In particular, a player leaving
// between two others cannot strand a stale callback or remove the other
// Shrine's flood test. Restore borrowed uniforms in reverse priority order.
const scenes = new WeakMap();
function attachEffects(scene, world, lights, flooded) {
  let shared = scenes.get(scene);
  if (!shared) {
    const list = [], before = scene.onBeforeRender, after = scene.onAfterRender;
    const localFlood = world.flooded;
    function compose(...args) {
      before.apply(this, args);
      for (const item of list) item.lights.compose();
    }
    function finish(...args) {
      for (let i = list.length - 1; i >= 0; i--) list[i].lights.restore();
      after.apply(this, args);
    }
    function floodedAt(x, z) {
      if (localFlood?.(x, z)) return true;
      for (const item of list) if (item.flooded(x, z)) return true;
      return false;
    }
    scene.onBeforeRender = compose;
    scene.onAfterRender = finish;
    world.flooded = floodedAt;
    shared = { list, detach() {
      if (scene.onBeforeRender === compose) scene.onBeforeRender = before;
      if (scene.onAfterRender === finish) scene.onAfterRender = after;
      if (world.flooded === floodedAt) world.flooded = localFlood;
      scenes.delete(scene);
    } };
    scenes.set(scene, shared);
  }
  const item = { lights, flooded };
  shared.list.push(item);
  return () => {
    shared.list.splice(shared.list.indexOf(item), 1);
    if (!shared.list.length) shared.detach();
  };
}

// Each staff writes its own uniforms. Borrow slots in the existing world
// shaders only while drawing, so neither simulation sees the other's writes.
function friendLights(air, world) {
  const local = air.uniforms, remote = { ...local };
  // A new seat can arrive mid-cast. Start its spell uniforms at rest
  // instead of cloning a live caster's rings, sky, winds and fold.
  const neutral = createAir().uniforms;
  const writable = ['uLamp', 'uLampCol', 'uLampOn', 'uPush', 'uGust', 'uGustDir', 'uGustTail', 'uShock',
    'uWell', 'uWellS', 'uHole', 'uTwist', 'uWind',
    'uCut', 'uCutO', 'uCutA', 'uCutB', 'uCutGlow',
    'uRing', 'uRingCol', 'uRingSides', 'uFlood', 'uRibs', 'uAxis', 'uClash', 'uLoose', 'uFold', 'uRiftPhase',
    'uSeal', 'uSealCol', 'uSealSides', 'uSealWritten', 'uPurpleHeat', 'uPurpleCut', 'uPurpleSky'];
  for (const name of writable) if (local[name]) remote[name] = neutral[name];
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
  let sky = false, savedSky = 0, enabled = false;
  function compose() {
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
    if (remote.uWell.value.w > local.uWell.value.w) { show('uWell'); show('uWellS'); }
    if (remote.uHole.value.w > local.uHole.value.w) show('uHole');
    if (remote.uTwist.value.w > local.uTwist.value.w) { show('uTwist'); show('uWind'); }
    if (remote.uCutGlow.value.x > local.uCutGlow.value.x)
      for (const k of ['uCut', 'uCutO', 'uCutA', 'uCutB', 'uCutGlow']) show(k);
    if ((remote.uFold.value.w || remote.uRiftPhase.value.z) && !(local.uFold.value.w || local.uRiftPhase.value.z))
      for (const k of ['uRibs', 'uAxis', 'uClash', 'uLoose', 'uFold', 'uRiftPhase']) show(k);
    if (remote.uFlood?.value.w && !local.uFlood.value.w) show('uFlood');
    let slot = local.uRing.value.length;
    for (let i = -1; i < remote.uRing.value.length; i++) {
      const ring = i < 0 ? remote.uSeal.value : remote.uRing.value[i];
      if (ring.w <= .002) continue;
      while (--slot >= 0 && local.uRing.value[slot].w > .002) {}
      if (slot < 0) break;
      borrow(local.uRing.value, slot, ring);
      borrow(local.uRingCol.value, slot, i < 0 ? remote.uSealCol.value : remote.uRingCol.value[i]);
      borrow(local.uRingSides.value, slot, i < 0 ? remote.uSealSides.value : remote.uRingSides.value[i]);
    }
    for (let i = 1; i <= 3; i++) {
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
  function reset() {
    restore();
    enabled = false;
    remote.uPurpleHeat.value.x = remote.uPurpleSky.value.w = remote.uShock.value.w = 0;
  }
  reset();
  return {
    air: { ...air, uniforms: remote }, weather, reset, compose, restore,
    enable() { enabled = true; },
  };
}

// Each Rift allocates a planner worker, the collapsing bank meshes and
// a second posed staff. Start those when this seat selects Rift, not as
// three new players arrive. The first press still uses the real caster.
function waitingRift(env) {
  let spell, contact;
  return {
    prepare() {
      if (spell) return;
      spell = createRift(env);
      spell.onContact = contact;
    },
    set onContact(fn) { contact = fn; if (spell) spell.onContact = fn; },
    get phase() { return spell?.phase ?? 'idle'; },
    get brace() { return spell?.brace ?? 0; },
    get locked() { return spell?.locked ?? false; },
    get charge() { return spell?.charge ?? 0; },
    update(dt, down) { spell?.update(dt, down); },
    dress() { spell?.dress(); },
    clear() { spell?.clear(); },
    cancel() { spell?.cancel(); },
  };
}

// The sender owns hit detection. Reproduce the same aim assistance and make
// spears follow his moving limb without applying damage twice or moving the
// local player's aim marker.
function aimAtTitan({ spells, constellation, vermilion, world, eye, titan, titanBody }) {
  if (titanBody) spells.foeBody = {
    get tall() { return titanBody.tall; },
    ray: (...args) => titanBody.ray(...args),
    pin: h => titanBody.pin(h),
    mark() {},
  };
  if (!titan) return;
  const aim = new Vector3(), from = new Vector3(), mid = new Vector3(), diff = new Vector3(), near = new Vector3();
  const facing = () => aim.copy(titan.chest).addScaledVector(from.copy(eye.position).sub(titan.chest).setY(0).normalize(), 3.4 * titan.tall / 26);
  constellation.target = vermilion.target = facing;
  vermilion.hits = (a, b) => {
    const floor = world.ground(titan.at.x, titan.at.z);
    for (const p of [mid.copy(a).lerp(b, .5), b]) {
      if (p.y > floor - 1 && p.y < floor + titan.tall * 1.02 &&
          Math.hypot(p.x - titan.at.x, p.z - titan.at.z) < .16 * titan.tall) return p;
    }
    diff.subVectors(b, a);
    const t = Math.min(1, Math.max(0, near.subVectors(titan.chest, a).dot(diff) / Math.max(1e-6, diff.lengthSq())));
    return near.copy(a).addScaledVector(diff, t).distanceTo(titan.chest) < 4.4 * titan.tall / 26 ? near : null;
  };
  vermilion.wide = (o, v) => {
    const floor = world.ground(titan.at.x, titan.at.z);
    let least = v.angleTo(diff.subVectors(titan.chest, o));
    for (let i = 0; i <= 6; i++) least = Math.min(least, v.angleTo(diff.set(titan.at.x, floor + titan.tall * i / 6, titan.at.z).sub(o)));
    return least;
  };
}

// Two field slots and one stream are sampled unconditionally by createSpells.
// Only Erebus needs Singularity. Keep unneeded fields dark on boss replicas.
const dark = { busy: false, phase: 'idle', light: { power: 0 }, update() {}, clear() {} };

export function createFriendCaster({ scene, world, air, fx, fire, ruin, sound, seat, model, walker, camera, mobile = false, lowDetail = () => false, encounter = null, titan, titanBody }) {
  const night = encounter === 'night', hyperion = encounter === 'sun', boss = night || hyperion;
  const group = new Group(), eye = new PerspectiveCamera(), tip = new Vector3();
  group.name = 'Friend spells';
  group.visible = false;
  scene.add(group);
  const lights = friendLights(air, world);
  const heard = sound?.friendCue?.() ?? ((what, o) => sound?.cue(what, o));
  // Aim through the sender's lens while rendering billboards for this screen.
  // Each wizard also needs a separate pool of debris held up by magic.
  const env = { scene: group, world, air: lights.air, fx, ruin: boss ? ruin : ruin.peerFields?.(seat) ?? ruin,
    fire, heard, camera: eye, viewer: camera, walker, model, mobile, lowDetail };
  const { smite, gaze } = night ? {} : createSky(env);
  const { constellation, earth } = hyperion
    ? { constellation: createConstellation({ ...env, brushDot: false, replica: true }) }
    : createStars(env);
  const { hole, twister, gather } = boss ? { hole: night ? createHole(env) : dark, twister: dark } : createFields(env);
  const grip = new Vector3();
  const beam = hyperion ? { set() {} } : createBeam(env.air);
  if (!hyperion) group.add(beam.mesh);
  const blast = createBlast(env);
  const explosionCue = p => heard('friendExplosion', { p });
  blast.onImpact = explosionCue;
  const zenith = createZenith(env), vermilion = createVermilion(env);
  // Red uses the camera for billboards. Purple also uses it for targeting
  // and terrain damage, so give it the sender's eye and a separate viewer.
  const red = boss ? null : createRed({ ...env, camera });
  const purpleWorld = Object.create(world);
  purpleWorld.purpleWeather = lights.weather;
  const purple = boss ? null : createPurple({ ...env, world: purpleWorld, camera: eye, viewer: camera });
  const lodestar = boss ? null : createLodestar(env);
  const nadir = boss ? null : createNadir({ ...env, cuts: 0, quality: () => lowDetail() ? .45 : .7 });
  const cleave = createCleave({ ...env, camera });
  const ownFlood = world.flooded;
  const domain = night ? null : createDomain({ ...env, camera: eye, cleave, thrift: lowDetail });
  const peerFlood = night ? () => false : world.flooded;
  world.flooded = ownFlood;
  const detach = attachEffects(scene, world, lights, peerFlood);
  const rift = boss ? null : model && waitingRift({ ...env, camera, walker, me: model, replica: true });
  const cuts = [];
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
  const palette = new Map((boss ? BOSS_SPELLS : friendKit).map(key => [key, SPELLS.findIndex(s => s.key === key)]).filter(([, index]) => index >= 0));
  const spells = createSpells({ ...env, staff, beam, blast, zenith, vermilion, red, purple, hole, twister, lodestar, nadir, cleave, domain, rift,
    smite, gaze, constellation, earth, gather, carried: [...palette.values()], only: true, remote: true });
  spells.hear = heard;
  spells.cast.from = walker.feet;
  if (boss) spells.apart = true;
  if (hyperion) aimAtTitan({ spells, constellation, vermilion, world, eye, titan, titanBody });
  let shield;

  let connected = false, pending = false, disposed = false;
  function aim(frame) {
    walker.feet.fromArray(frame.p);
    walker.grounded = frame.grounded;
    walker.yaw = frame.y;
    walker.pitch = frame.pitch;
    eye.position.fromArray(frame.eye);
    eye.quaternion.fromArray(frame.q).normalize();
    if (frame.fov >= 10 && frame.fov <= 160 && frame.aspect >= .2 && frame.aspect <= 6 &&
        (eye.fov !== frame.fov || eye.aspect !== frame.aspect)) {
      eye.fov = frame.fov;
      eye.aspect = frame.aspect;
      eye.updateProjectionMatrix();
    }
    eye.updateMatrixWorld();
    if (frame.tip) tip.fromArray(frame.tip);
    else if (model) model.held.heart(tip);
    else tip.copy(eye.position);
  }
  function select(key) {
    const index = palette.get(key);
    if (!(index >= 0)) return false;
    if (key === 'rift') rift?.prepare();
    if (index !== spells.selected) spells.select(index, false);
    return true;
  }
  function advance(dt) {
    if (cuts.length && !cleave.busy) {
      const { eye, a, b } = cuts.shift();
      cleave.strike(eye, a, b, { stops: false, after: false, hold: false, circle: false });
    }
    if (gaze?.busy) gaze.who(walker.feet);
    if (smite?.busy) smite.who(walker.feet, tip, model?.held.group.getWorldPosition(grip) ?? tip);
    earth?.update(dt, dt);
    constellation.update(dt, dt);
    vermilion.update(dt, dt, camera.position);
    spells.update(dt, dt);
    group.visible = true;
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
    // The brush moves independently of the view and Shrine has two variants.
    // Their committed strokes / choices arrive explicitly on the ordered link.
    if (key === 'cleave' || key === 'domain') { spells.release(); return; }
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
    cuts.length = 0;
    if (shield) {
      shield.lower();
      shield.update(2, walker.feet); // Finish even the last outgoing dial.
    }
    connected = pending = false;
    spells.reset();
    spells.rested();
    group.visible = false;
    lights.reset();
    Object.assign(pose, { power: 1, circle: 0, kick: 0, pour: false });
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    reset();
    detach();
    purple?.dispose();
    group.removeFromParent();
    const resources = new Set();
    group.traverse(o => {
      if (o.isInstancedMesh) resources.add(o);
      if (o.geometry) resources.add(o.geometry);
      if (o.material) for (const m of [].concat(o.material)) resources.add(m);
    });
    for (const resource of resources) resource.dispose();
  }
  const controllers = { purple, red, zenith, lodestar, nadir, cleave, domain, ...(rift && { rift }), explosion: blast,
    smite, gaze, constellation, earth, singularity: hole, tornado: twister, gather };
  return {
    tick, event, reset, dispose, eye, explosionCue, spells, red, purple, blast, zenith, vermilion,
    lodestar, nadir, cleave, domain, rift, smite, gaze, constellation, earth, hole, twister, gather,
    // Keep the shield's resources in this caster's group, but only allocate
    // its seven glass dials when a friend first tries to guard.
    get shield() { return shield; },
    shieldForGuard() { if (night) return shield ??= createGreatShield(env); },
    cut(eye, a, b) {
      if (cuts.length < 12) cuts.push({ eye, a, b });
    },
    get pose() { return pose; },
    get frost() { return spells.cast.pour === 'frost' ? spells.cast : null; },
    get active() {
      if (!connected) return null;
      const selected = SPELLS[spells.selected].key;
      if (spells.triggerHeld || spells.cast.pour || (controllers[selected] && controllers[selected].phase !== 'idle')) return selected;
      if (vermilion.count) return 'vermilion';
      if (spells.busy) return spells.bolts.length ? 'fire' : 'wind';
      for (const [key, spell] of Object.entries(controllers)) if (spell && spell.phase !== 'idle') return key;
      return null;
    },
  };
}
