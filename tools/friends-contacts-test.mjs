// node --test tools/friends-contacts-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three';
globalThis.location = new URL('http://127.0.0.1/' + 'a'.repeat(32) + '/?sandbox&friends=host');
const { watchCasts } = await import('../src/friends/contacts.js');
const { linkStars } = await import('../src/friends/stars.js');
const { createVermilion } = await import('../src/vermilion.js');

const v = (...args) => new Vector3(...args);
const centre = v(0, 1, -6), forward = v(0, 0, -1);
function room(host = true) {
  // Seat two is the caster. The fourth wizard stands between them and
  // seat zero, with a third target just off to one side.
  const seats = [v(0, 0, -10), v(3, 0, -6), v(), v(0, 0, -5)].map(feet => ({
    kit: { spells: { cast: {} } },
    walker: { feet, yaw: Math.PI, pitch: 0 },
  }));
  const hits = [], heals = [];
  const state = { on: true, seats: seats.map(() => ({ hp: 150 })) };
  const camera = new PerspectiveCamera(), eye = camera.position.set(0, 1, 0);
  const world = {
    ground: () => 0, trees: [], water: -99,
    aim(p, d, far) { return { dist: far, none: true }; },
  };
  const fx = { spawn() {}, rnd: () => .001 };
  const kit = Object.assign(seats[2].kit, {
    blast: {}, red: {}, purple: {}, zenith: {}, nadir: {}, lodestar: {}, rift: {}, cleave: {},
    domain: { centre, radius: 6 }, smite: {}, gaze: { ground: centre, foot: 6 },
    constellation: {}, earth: {}, hole: { phase: 'idle' }, twister: {}, gather: { phase: 'idle' },
    vermilion: createVermilion({ fx, air: { uniforms: {uNow: {value: 0}} }, world, scene: new Scene() }),
  });
  const watch = watchCasts({
    by: 2, from: seats[2].walker, active: i => !!seats[i], state: () => state, seats,
    host, kit, world, camera, eye: () => eye,
    mend: (...args) => heals.push(args),
    hit(i, amount, shove, origin, bind, key, lift, by) {
      assert.equal(by, 2);
      assert.notEqual(i, by);
      hits.push([i, key, amount]);
    },
  });
  const struck = key => hits.filter(h => h[1] === key).map(h => h[0]);
  return { kit, seats, state, watch, hits, struck, heals, eye, world };
}

test('one blast hits three wizards, a piercing Purple hits each only once and no caster hits themselves', () => {
  const { kit, hits, struck, watch } = room();
  kit.blast.onImpact(centre);
  kit.red.sparring.impact(centre);
  kit.spells.sparring.burst(centre, 1);
  kit.zenith.onLand({ at: centre, reach: 12 });
  kit.rift.onContact(v(), forward);
  Object.assign(kit.nadir, { phase: 'after', ground: centre, might: 2 });
  Object.assign(kit.lodestar, { phase: 'after', centre });
  kit.gaze.onBeat(1);
  kit.earth.landed(v(0, 1.1, -6.25), forward);
  for (const victim of kit.domain.victims()) { victim.hurt(); victim.hurt(); }
  for (const first of [true, false, false]) kit.purple.onPass(centre, 5, first);
  watch.tick(.016); watch.tick(.016);
  for (const key of ['explosion', 'red', 'fire', 'zenith', 'rift', 'nadir', 'lodestar', 'gaze', 'earth', 'domain', 'purple'])
    assert.deepEqual(struck(key), [0, 1, 3], key);
  assert.deepEqual(hits.filter(h => h[1] === 'purple').map(h => h[2]), [110, 110, 110]);
});

test('nearest wizard gets Chains and Growth, and a wall absorbs an intercepted staff bolt', () => {
  const { eye, kit, watch, struck, heals, world } = room();
  assert.equal(kit.red.sparring.aim(eye, forward, 3), null);
  assert.equal(kit.red.sparring.aim(eye, forward, 20), 5);
  const bolt = { p: v(0, 1, -20) };
  assert(kit.spells.sparring.stops(bolt, eye));
  assert.equal(bolt.p.z, -5);
  world.aim = () => ({ dist: 1 });
  assert(!kit.spells.chains(forward));
  world.aim = () => ({ dist: 100 });
  assert(kit.spells.chains(forward));
  assert(!kit.spells.chains(forward));
  assert.deepEqual(struck('chains'), [3]);
  kit.spells.sparring.aim(eye, forward, 20);
  kit.spells.cast = { pour: 'growth', onFriend: true };
  watch.tick(.02);
  assert.deepEqual(heals, [[3, 2]]);
});

test('simultaneous Vermilion shots lock on different wizards and keep their own target', () => {
  const { eye, kit, seats, struck } = room();
  const spell = kit.vermilion;
  spell.scatter = () => () => .25;
  assert(spell.shoot(eye, forward));
  assert(spell.shoot(eye, v(3, 0, -6), { n: 2 }));
  assert.equal(spell.shots[0].lock, true);
  assert.equal(spell.shots[1].lock, true);
  assert.equal(spell.shots[0].tracking.index, 3);
  assert.equal(spell.shots[1].tracking.index, 1);
  // Aim away after firing. The first two targets are still hit.
  seats[2].walker.yaw = 0;
  for (let i = 0; i < 60; i++) spell.update(1 / 60, 1 / 60, eye);
  assert.deepEqual(struck('vermilion').sort(), [1, 3]);
});

test('a planted spear has one owner, the lightning splashes others, and rejoining drops the pin', () => {
  const { eye, kit, seats, struck, watch } = room();
  const body = kit.spells.foeBody;
  assert.equal(body.ray(eye, forward, 4), null);
  const pin = body.pin(body.ray(eye, forward));
  assert.equal(pin.seat, 3);
  const impact = { onHim: true, seat: pin.seat, p: centre, might: 1 };
  kit.smite.onImpact({ ...impact, what: 'plant' });
  kit.smite.onImpact({ ...impact, what: 'strike' });
  assert.deepEqual(struck('smite'), [3, 0, 1, 3]);
  const other = seats[3];
  seats[3] = null;
  watch.forget(3);
  assert(pin.detached());
  seats[3] = other;
  assert(pin.detached());
});

test('Constellation and Earth track the nearest wizard, Great Constellation pierces a line', () => {
  const { eye, kit, seats, watch, struck } = room();
  kit.earth.loosed();
  assert(kit.earth.rival.present);
  assert.equal(kit.earth.rival.feet, seats[3].walker.feet);
  assert.equal(kit.constellation.target().z, -5);
  const shot = {};
  kit.constellation.passed(eye, v(0, 1, -14), false, shot);
  kit.constellation.passed(eye, v(0, 1, -14), false, shot);
  kit.constellation.passed(eye, v(0, 1, -14), true);
  assert.deepEqual(struck('constellation'), [3]);
  assert.deepEqual(struck('great'), [0, 3]);
  watch.forget(3);
  assert(!kit.earth.rival.present);
  seats[3] = null;
  assert.equal(kit.constellation.target().z, -10);
});

test('a single cut, gust or gravity field reaches each target independently', () => {
  const { kit, watch, struck } = room();
  const gust = { hit: new Set(), x: 0, z: -6, wide: 12 };
  kit.spells.sparring.gust(gust);
  kit.spells.sparring.gust(gust);
  kit.cleave.onCut({ eye: v(0, 1, 0), n: v(0, 1, 0), e1: forward, e2: v(1, 0, 0), theta: 1, reach: 14 });
  Object.assign(kit.hole, { phase: 'open', centre, ground: centre, radius: 2, grip: 1 });
  Object.assign(kit.twister, { phase: 'live', base: centre, fire: 0 });
  Object.assign(kit.gather, { phase: 'after', centre, ground: centre, radius: 6, shockR: 12 });
  watch.tick(.02);
  watch.tick(.02);
  for (const key of ['wind', 'cleave', 'singularity', 'tornado', 'gather'])
    assert.deepEqual(struck(key), [0, 1, 3], key);
});

test('no player damage for guests, truces, vacant seats or fallen wizards', () => {
  for (const host of [true, false]) {
    const { kit, seats, state, struck } = room(host);
    state.on = false;
    kit.blast.onImpact(centre);
    assert.deepEqual(struck('explosion'), []);
    state.on = true;
    seats[0] = null;
    state.seats[1].hp = 0;
    kit.blast.onImpact(centre);
    assert.deepEqual(struck('explosion'), host ? [3] : []);
    state.seats[2].hp = 0;
    kit.blast.onImpact(centre);
    assert.deepEqual(struck('explosion'), host ? [3] : []);
  }
});

test('one brush sends a single broadcast while all three observers draw independent circles', () => {
  const local = { constellation: {}, earth: {} }, sent = [], links = [], marks = [];
  function add() {
    const index = marks.length;
    marks.push([]);
    links.push(linkStars({ local, ready: () => true, send: m => sent.push(m),
      caster: { constellation: { phase: 'idle', writeAt: (x, y) => marks[index].push([x, y]) }, earth: {} },
    }));
  }
  add();
  local.constellation.sketch.begin(new Quaternion(), 123);
  add(); add();
  local.constellation.sketch.circle(.2, .3);
  assert.equal(sent.length, 2);
  links[0].receive(sent[1]);
  links[2].receive(sent[1]);
  assert.deepEqual(marks, [[[.2, .3]], [], [[.2, .3]]]);
});
