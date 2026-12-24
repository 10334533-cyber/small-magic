import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import { createSparring } from '../src/friends/sparring.js';
import { createDuo, DIAL, LIFE, WARD, LAYERS, RECHARGE, REFILL, RECOVERY, RETURN_MAX } from '../src/friends/duo.js';

test('shield stops chill, Growth thaws a friend without overhealing or reviving', () => {
  const events = [], room = createDuo(m => events.push(m));
  const target = room.seats[0];
  room.set(true);
  room.protect(0, true);
  const frost = () => room.strike(0, 7, true, null, false, 'frost');
  frost();
  assert.equal(target.chill, 0);
  room.protect(0, false);
  frost();
  assert.ok(target.chill > 0);
  room.tick(.8);
  assert.equal(target.chill, 0);
  frost();
  room.mend(0, 1);
  assert.equal(target.chill, 0);
  assert.equal(target.hp, LIFE - 8);
  room.mend(0, 1);
  room.mend(0, 1);
  assert.equal(target.hp, LIFE);
  assert.equal(events.at(-1).event.healed, 2);
  assert.equal(room.mend(0, 1), false);
  room.strike(0, LIFE, false);
  assert.equal(room.mend(0, 1), false);
  assert.equal(target.hp, 0);
});

test('friends start safe and toggling restores both players', () => {
  const room = createDuo(() => {});
  room.protect(1, true);
  assert.equal(room.strike(1, LIFE, true), false);
  assert.equal(room.seats[1].guard, false);
  room.set(true);
  room.strike(0, LIFE, false);
  room.strike(1, 25, true, null, true);
  room.set(false);
  for (const seat of room.seats) {
    assert.equal(seat.hp, LIFE);
    assert.equal(seat.bound + seat.down, 0);
    assert.equal(seat.ward, WARD);
  }
});

test('seven frontal dials absorb hits, rear hits bypass them, recharge takes time', () => {
  const history = [], room = createDuo(m => history.push(m));
  const s = room.seats[1];
  room.set(true);
  assert.equal(LAYERS, 7);
  assert.equal(WARD, 84);
  room.protect(1, true);
  room.strike(1, DIAL, true, [2, 3, 4], true, 'chains');
  assert.equal(s.ward, WARD - DIAL);
  assert.equal(s.bound, 0);
  assert.equal(history.at(-1).event.push, null);
  room.strike(1, 10, false);
  assert.equal(s.hp, LIFE - 10);
  room.tick(10);
  assert.equal(s.ward, WARD - DIAL, 'no recharge while held');
  room.strike(1, 106, true, null, false, 'explosion');
  assert.equal(s.hp, LIFE - 10 - (106 - 6 * DIAL));
  assert.equal(s.ward, 0);
  assert.equal(s.stored, 0);
  room.protect(1, true);
  assert.equal(s.guard, false);
  room.tick(RECHARGE - .1);
  assert.equal(s.ward, 0);
  room.tick(.1);
  assert.equal(s.ward, DIAL);
  room.tick(REFILL * 3);
  assert.equal(s.ward, DIAL * 4);
  room.tick(REFILL * 4);
  assert.equal(s.ward, WARD);
  assert.equal(s.charge, 0);
  assert.equal(history[0].seats[1].hp, LIFE);
});

test('a direct Purple burns through full and chipped shields for its original 110 damage', () => {
  const history = [], room = createDuo(m => history.push(m));
  for (const chip of [0, 13, WARD - 1]) {
    room.set(true);
    room.protect(0, true);
    room.strike(0, chip, true);
    const shove = [8, 6, 0];
    room.strike(0, 110, true, shove, false, 'purple');
    const s = room.seats[0];
    assert.equal(s.ward, 0);
    assert.equal(s.guard, false);
    assert.equal(s.stored, 0);
    assert.equal(s.hp, LIFE - 110);
    assert.deepEqual(history.at(-1).event.push, shove);
    room.protect(0, false, true);
    assert(!history.at(-1).event.back);
  }
});

test('a sliver of shield still stops chains, facing away leaves the wizard vulnerable', () => {
  const room = createDuo(() => {});
  for (const front of [true, false]) {
    room.set(true);
    room.protect(1, true);
    room.strike(1, WARD - 1, true);
    room.strike(1, 12, front, null, true, 'chains');
    const s = room.seats[1];
    assert.equal(s.guard, false);
    assert.equal(s.bound, front ? 0 : 5);
    assert.equal(s.ward, front ? 0 : 1);
    assert.equal(s.hp, front ? LIFE : LIFE - 12);
  }
});

test('small spells chip glass, fire and cleave scale with power, blocked Red still pushes', () => {
  const events = [], room = createDuo(m => events.push(m.event));
  for (const [key, amount, spent] of [
    ['vermilion', 13, 7], ['frost', 7, 4], ['fire', 23, 23], ['fire', 45, 45],
    ['cleave', 43, 43], ['red', 62, 62], ['wind', 12, 12],
  ]) {
    room.set(true);
    room.protect(0, true);
    room.strike(0, amount, true, [7, 4, 0], false, key);
    assert.equal(room.seats[0].ward, WARD - spent, key);
    assert.equal(room.seats[0].hp, LIFE, key);
    const p = events.at(-1).push;
    if (key === 'red' || key === 'wind') assert(p[0] > 0 && p[0] < 7, key);
    else assert.equal(p, null, key);
  }
});

test('counter only consumes one intentional release and never rebounds forever', () => {
  const events = [], room = createDuo(m => events.push(m.event));
  room.set(true);
  room.protect(0, true);
  room.strike(0, 13, true, null, false, 'vermilion');
  room.protect(0, false);
  assert.equal(events.at(-1), undefined, 'opening a menu should not throw');
  room.protect(0, true);
  room.strike(0, 64, true);
  room.protect(0, false, true);
  const { back } = events.at(-1);
  assert.equal(back, RETURN_MAX);
  assert.equal(room.seats[0].stored, 0);
  room.protect(0, false, true);
  room.protect(0, true);
  assert.equal(events.filter(e => e?.back).length, 1);
  assert.equal(room.seats[0].guard, false);
  room.protect(1, true);
  room.strike(1, back, true, null, false, 'counter');
  assert.equal(room.seats[1].ward, WARD - back);
  assert.equal(room.seats[1].stored, 0);
  room.protect(1, false, true);
  assert.equal(events.filter(e => e?.back).length, 1);
  room.tick(RECOVERY);
  room.protect(0, true);
  assert(room.seats[0].guard);
});

test('a chain blocks guarding, a KO clears the chain, respawn is protected and repeatable', () => {
  const events = [], room = createDuo(m => events.push(m.event));
  const s = room.seats[0];
  room.set(true);
  for (let i = 0; i < 3; i++) {
    room.strike(0, 12, false, null, true);
    room.protect(0, true);
    assert.equal(s.guard, false);
    assert.equal(s.bound, 5);
    room.strike(0, LIFE, false);
    assert.equal(s.bound, 0);
    assert.equal(s.hp, 0);
    assert.equal(room.strike(0, LIFE, false), false);
    room.tick(2);
    assert.equal(s.hp, 0);
    room.tick(.5);
    assert.equal(s.hp, LIFE);
    assert.equal(room.strike(0, LIFE, false), false);
    room.tick(2);
  }
  assert.equal(events.filter(e => e?.spawn).length, 3);
});

// Exercise real hit callbacks, shield and chain controllers with four
// independent health snapshots. The transport carries JSON, as in the room.
function party(t) {
  const present = [true, true, true, true], clients = [], history = [];
  const start = [[20, 20], [0, 18], [0, 7], [0, 0]];
  const world = {
    aim: (_, __, dist) => ({ dist, none: !world.wall }),
    ground: () => 0, ceiling: () => null,
  };
  for (let mine = 0; mine < 4; mine++) {
    const scene = new Scene();
    const seats = start.map(([x,z], i) => {
      const walker = { feet: new Vector3(x, 0, z), yaw: i === 3 ? 0 : Math.PI, pitch: 0,
        vel: new Vector3(), shove() {} };
      const model = { body: new Group() };
      model.body.visible = false;
      const eye = new PerspectiveCamera();
      eye.position.copy(walker.feet).setY(1.2);
      const kit = { eye, reset() {}, spells: { cast: {}, release() {}, reset() {}, rested() {} },
        cleave: { cancel() {} }, domain: { cancel() {} }, gaze: {}, constellation: {},
        earth: {}, smite: {}, zenith: {}, nadir: {}, blast: {}, red: {}, purple: {},
        lodestar: {}, vermilion: {}, rift: {}, twister: {}, hole: { phase: 'idle' }, gather: { phase: 'idle' } };
      return { kit, walker, model };
    });
    const client = { seats, scene, respawns: 0 };
    clients.push(client);
    client.spar = createSparring({
      host: !mine, mine, seats, scene, camera: seats[mine].kit.eye,
      world, fx: { spawn() {} }, ready: () => true, active: i => present[i],
      cancel() {}, spawn() { client.respawns++; },
      send(packet) {
        assert.equal(mine, 0, 'only host publishes health');
        if (client.blocked) return false;
        history.push(packet);
        for (let i = 1; i < clients.length; i++) if (present[i]) clients[i].spar.receive(JSON.parse(JSON.stringify(packet)));
      },
    });
  }
  t.after(() => {
    for (const c of clients) {
      c.spar.dispose();
      assert.equal(c.scene.children.length, 0, 'no leaked guard or chain nodes');
    }
  });
  const { seats, spar } = clients[0];
  const change = (i, joined) => {
    present[i] = joined;
    for (const c of clients) if (present[c.spar.mine]) c.spar.attach(i);
    spar.sync();
  };
  const agree = () => {
    for (const c of clients) if (present[c.spar.mine])
      assert.deepEqual(c.spar.health, spar.health);
  };
  return { clients, spar, history, seats, world, change, agree };
}

test('a shield counter strikes the nearest living target, once, even across a long frame', t => {
  const { seats, spar, clients, agree, change, world } = party(t);
  const launch = () => {
    spar.reset(true);
    spar.peerGuard(3, true, false);
    // Shoot from seat 1 at seat 3. Seat 2 stands closer for the return.
    seats[1].kit.spells.sparring.burst(new Vector3(0, 1, 0), 0);
    assert.equal(spar.health[3].stored, 23);
    spar.peerGuard(3, false, true);
    spar.before(.45);
    spar.before(.2);
    agree();
  };
  launch();
  assert.deepEqual(spar.health.map(s => s.hp), [LIFE, LIFE, LIFE - 12, LIFE]);
  assert.equal(clients[0].spar.notice, '', 'bystander has no hit marker');
  assert.match(clients[3].spar.notice, /Returned/);
  change(2, false);
  launch();
  assert.deepEqual(spar.health.map(s => s.hp), [LIFE, LIFE - 12, LIFE, LIFE]);
  world.wall = true;
  launch();
  assert(spar.health.every(s => s.hp === LIFE));
});

test('Chains, Purple and seat changes leave other duels intact', t => {
  const { seats, clients, spar, change, agree } = party(t);
  assert.equal(clients[3].spar.toggle(), false);
  assert(spar.toggle());
  assert(seats[3].kit.spells.chains(new Vector3(0, 0, 1)));
  assert.deepEqual(spar.health.map(s => s.bound), [0, 0, 5, 0]);
  assert(clients[2].spar.bound);
  spar.tick(.03);
  const target = new Vector3(0, 1, 18);
  seats[3].kit.purple.onPass(target, 2, true);
  assert.equal(spar.health[1].hp, 40);
  change(2, false);
  assert(spar.on);
  assert.equal(spar.health[2].bound, 0);
  assert.equal(spar.health[1].hp, 40);
  change(2, true);
  assert(spar.health[2].hp === LIFE && !spar.health[2].bound);
  assert.equal(spar.health[1].hp, 40);
  agree();
  change(1, false);
  change(3, false);
  assert(spar.on);
  change(2, false);
  assert(!spar.on);
  assert(!spar.toggle());
});

test('departures discard a charged guard and its counter without cancelling unrelated throws', t => {
  const { seats, spar, clients, change, agree, history } = party(t);
  assert(spar.toggle());
  spar.peerGuard(3, true, false);
  seats[1].kit.spells.sparring.burst(new Vector3(0, 1, 0), 0);
  assert.equal(spar.health[3].stored, 23);
  const inFlight = history.at(-1);
  change(3, false);
  assert.equal(inFlight.seats[3].stored, 23, 'departure rewrote the previous snapshot');
  assert.equal(clients[0].scene.children.length, 0);
  assert.equal(spar.health[3].stored, 0);
  change(3, true);
  spar.peerGuard(3, false, true);
  spar.before(.4);
  assert(spar.health.every(s => s.hp === LIFE));
  spar.peerGuard(3, true, false);
  seats[1].kit.spells.sparring.burst(new Vector3(0, 1, 0), 0);
  spar.peerGuard(3, false, true);
  change(1, false);
  spar.before(.4);
  assert.equal(spar.health[2].hp, LIFE - 12);
  agree();
});

test('a truce survives a temporarily full relay queue without replaying an old event', t => {
  const { clients, spar, history, agree } = party(t);
  assert(spar.toggle());
  spar.peerGuard(1, true, false);
  clients[0].blocked = true;
  assert(spar.toggle());
  assert(!spar.on);
  assert(clients[1].spar.on);
  spar.before(.03);
  clients[0].blocked = false;
  spar.before(.03);
  assert(!clients[1].spar.on);
  assert(!history.at(-1).event);
  agree();
});

test('a four-way neutral impact can KO everyone and respawn each exactly once', t => {
  const { clients, spar, agree } = party(t);
  assert(spar.toggle());
  spar.impact(new Vector3(0, 1, 7), 100, 240, 'zenith');
  assert(spar.health.every(s => s.hp === 0 && s.down > 0));
  for (const c of clients) assert(c.spar.dead);
  agree();
  spar.before(2.41);
  spar.sync();
  for (const c of clients) {
    assert.equal(c.respawns, 1);
    assert(c.spar.health.every(s => s.hp === LIFE && s.safe === 2));
  }
  agree();
});

test('Growth honours the actual caster, even when another wizard is down', () => {
  const room = createDuo(() => {});
  room.set(true);
  room.strike(0, LIFE, false);
  room.strike(2, 20, false);
  assert.equal(room.mend(2, 0), false);
  assert.equal(room.mend(2, 2), false);
  assert(room.mend(2, 3));
  assert.equal(room.seats[2].hp, LIFE - 14);
});
