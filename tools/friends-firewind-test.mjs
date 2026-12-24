import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Scene, Vector3 } from 'three';
import { createFirewind } from '../src/friends/firewind.js';
import { createAir } from '../src/air.js';
import { createTwister } from '../src/twister.js';

function room() {
  const sent = [];
  let blocked = false;
  function player(host) {
    const fx = { spawn() {}, rnd: () => .5 };
    const fire = {
      hot: 0, lights: 0, quenches: 0, near() { return this.hot; },
      ignite() { this.lights++; }, fan() {},
      quench() { this.hot = 0; this.quenches++; },
    };
    const world = {
      trees: [], ground: () => 0, grassAt: () => 1,
      state: { x0: -4, z0: -4, cell: 1, N: 8, data: new Uint8Array(256) },
    };
    const kit = () => ({
      eye: new PerspectiveCamera(), spells: { cast: {} },
      twister: createTwister({ air: createAir(), world, fx, fire, scene: new Scene() }),
    });
    const local = kit(), caster = kit();
    const ruin = { wall: false, ray: () => ruin.wall ? .5 : null };
    const wind = createFirewind({
      local, caster, host, ready: () => true, camera: local.eye, fx, fire, ruin,
      send(m) { assert(host); if (blocked) return false; sent.push(m); return true; },
    });
    function tick() {
      for (const k of [local, caster]) k.twister.update(1/30, 1/30, k.eye.position);
      wind.tick(1/30);
    }
    return { kits: host ? [local, caster] : [caster, local], wind, fire, ruin, tick };
  }
  const host = player(true), guest = player(false);
  function step(n) {
    while (n-- > 0) {
      host.tick();
      for (const m of sent.splice(0)) guest.wind.receive(m);
      guest.tick();
    }
  }
  return { host, guest, step, block(v) { blocked = v; } };
}

for (const i of [0, 1]) test('seat ' + i + ' accepts a crossing Fire bolt and the other wizard can extinguish it', () => {
  const { host, guest, step, block } = room();
  const seats = [host, guest];
  const bolt = (x, y) => ({ p: new Vector3(x, y, 4), v: new Vector3(0, 0, -80), big: .8 });
  for (const seat of seats) seat.kits[i].twister.begin(new Vector3());
  step(70);
  for (const seat of seats) {
    assert(seat.kits[i].twister.down);
    assert.equal(seat.kits[i].twister.fire, 0);
    const cast = seat.kits[1-i].spells.firewind;
    assert.equal(cast(bolt(0, 40), .1), false);
    assert.equal(cast(bolt(5, 1), .1), false);
    seat.ruin.wall = true;
    assert.equal(cast(bolt(0, 1), .1), false);
    seat.ruin.wall = false;
    assert.equal(cast(bolt(0, 1), .1), true);
  }
  block(true);
  step(2);
  assert.equal(guest.wind.count, 0);
  block(false);
  step(18);
  for (const seat of seats) {
    assert.equal(seat.wind.count, 1);
    assert(seat.kits[i].twister.fire > .9);
    assert(seat.fire.lights > 0);
    seat.kits[1-i].spells.cast = { pour: 'frost', target: new Vector3(0, 0, 0), spread: 2 };
  }
  step(15);
  for (const seat of seats) {
    assert.equal(seat.wind.doused, 1);
    assert.equal(seat.fire.quenches, 1);
    assert.equal(seat.kits[i].twister.fire, 0);
    seat.wind.reset();
    assert.equal(seat.wind.count, 0);
    seat.wind.dispose();
    assert.equal(seat.kits[i].twister.temper, undefined);
    assert.equal(seat.kits[1-i].spells.firewind, undefined);
  }
});

test('ground fire is host-led and invalid messages are ignored', () => {
  const { host, guest, step } = room();
  for (const seat of [host, guest]) seat.kits[0].twister.begin(new Vector3());
  guest.fire.hot = 6;
  step(110);
  assert.equal(guest.kits[0].twister.fire, 0);
  for (const evt of [
    { i: 9, heat: 1, change: 'lit' }, { i: 0, heat: 9, change: 'lit' },
    { i: 0, heat: 1, change: 'bad' }, { i: 0, heat: NaN, change: 'lit' },
  ]) guest.wind.receive(evt);
  host.wind.receive({ i: 0, heat: 1, change: 'lit' });
  assert.equal(host.wind.count + guest.wind.count, 0);
  host.fire.hot = 6;
  step(60);
  assert.equal(host.wind.count, 1);
  assert.equal(guest.wind.count, 1);
  assert(guest.kits[0].twister.fire > .9);
});
