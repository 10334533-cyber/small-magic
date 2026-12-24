// node --test tools/friends-interactions-test.mjs
// Native spell visuals and flight are exercised in the individual spell
// suites. These tests control the exact paths of four concurrent casts.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { createInteractions } from '../src/friends/interactions.js';

const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
function orb() {
  return {
    centre: v(), radius: 1, might: 4, heading: v(), phase: 'idle',
    launch(x, z, sign) {
      this.centre.set(x, 2, z);
      this.heading.set(sign, 0, 0);
      this.phase = 'flight';
    },
    clear() { this.phase = 'idle'; },
    collide(p, ...args) {
      this.centre.copy(p);
      this.phase = 'clash';
      this.blast = args.at(-1);
    },
    fuse(p, dir) {
      if (this.phase !== 'idle') return false;
      this.phase = 'flight';
      this.centre.copy(p);
      this.heading.copy(dir);
      return true;
    },
  };
}
function seat() {
  return { kit: {
    purple: orb(), zenith: orb(), eye: new PerspectiveCamera(),
    spells: { cast: {}, broken() { this.released = true; } },
    red: { phase: 'fly', clear() { this.phase = 'idle'; } },
    lodestar: { phase: 'idle', radius: 1, centre: v(), absorb() { this.phase = 'idle'; } },
    twister: { phase: 'idle', base: v(), down: false, fire: 0 },
  } };
}
function room(t, mine = 0) {
  const seats = Array.from({ length: 4 }, seat);
  const messages = [], hits = [];
  const state = { blocked: false };
  const magic = createInteractions({
    seats, mine, host: mine === 0, active: i => !!seats[i], camera: seats[mine].kit.eye,
    fx: { spawn() {} }, fire: { quench() {} },
    send(m) { assert.equal(mine, 0); return !state.blocked && messages.push(structuredClone(m)); },
    impact(...args) { hits.push(args); },
  });
  t.after(() => magic.dispose());
  function replace(i, next = null) { seats[i] = next; magic.attach(i); }
  return { state, magic, hits, messages, kits: seats.map(s => s.kit), replace };
}

for (const key of ['purple', 'zenith']) test('two simultaneous ' + key + ' clashes survive on every screen', t => {
  const host = room(t), others = [1, 2, 3].map(i => room(t, i));
  for (const view of [host, ...others]) {
    for (const [i, k] of view.kits.entries()) k[key].launch(i % 2 ? 8 : -8, i < 2 ? 1 : 30, i % 2 ? -1 : 1);
    view.magic.tick(1/20);
    for (const k of view.kits) k[key].centre.x *= -1;
    view.magic.tick(1/20);
  }
  assert.deepEqual(host.messages.map(({ a, b }) => [a, b]), [[0, 1], [2, 3]]);
  for (const view of others) {
    assert(!view.magic.receive({ ...host.messages[0], b: 0 }));
    for (const m of host.messages) {
      assert(view.magic.receive(m));
      assert(!view.magic.receive(m));
    }
  }
  for (const [mine, view] of [host, ...others].entries()) {
    const bursts = view.kits.map(k => k[key]).filter(s => s.phase === 'clash');
    assert.equal(view.magic.clashes.count, 2);
    assert.equal(view.kits[mine][key].phase, 'clash');
    assert.deepEqual(bursts.map(s => s.centre.z), [1, 30]);
    for (const s of bursts) s.blast?.(s.centre, 8);
    view.magic.tick(1/20);
    assert.equal(view.hits.length, mine === 0 ? 2 : 0);
  }
});

test('the first of two crossings wins and a third caster still hits', t => {
  const { kits, magic, messages } = room(t);
  const [far, other, near, source] = kits.map(k => k.purple);
  source.launch(-12, 0, 1);
  far.launch(7, 0, -1);
  near.launch(1, 0, -1);
  other.launch(0, 24, -1);
  magic.tick(1/20);
  const hits = [];
  for (const [i, k] of kits.entries()) {
    k.purple.onPass = () => hits.push(i);
    assert(k.purple.deferPass(v(), 1, true));
  }
  source.centre.x = 11;
  magic.tick(1/20);
  assert.deepEqual(messages.map(({ a, b }) => [a, b]), [[2, 3]]);
  assert.deepEqual(hits, [0, 1]);
  assert.equal(other.phase, 'flight');
});

test('a bystander keeps their own flight, and replacement slots cannot inherit impacts or hooks', t => {
  const { magic, kits, state, replace, messages, hits } = room(t);
  state.blocked = true;
  kits[0].zenith.launch(8, 20, -1);
  kits[1].zenith.launch(0, 0, -1);
  kits[3].zenith.launch(-1, 0, 1);
  let landed = 0;
  assert(kits[0].zenith.deferLand(() => landed++));
  magic.tick(1/20);
  assert.equal(landed, 1);
  assert.equal(magic.clashes.count, 1);
  const blast = kits[1].zenith.blast;
  replace(3);
  assert.equal(kits[3].red.intercept, undefined);
  assert.equal(kits[3].twister.temper, undefined);
  assert.equal(kits[3].purple.deferPass, null);
  const replacement = seat();
  replace(3, replacement);
  assert.equal(typeof replacement.kit.red.intercept, 'function');
  state.blocked = false;
  blast(v(), 12);
  magic.tick(1/20);
  assert.deepEqual([messages.length, hits.length], [0, 0]);
});

test('Red fuses with the nearest other Blue and sends both seat numbers to observers', t => {
  const host = room(t), observer = room(t, 1);
  for (const view of [host, observer]) {
    for (const [i, k] of view.kits.entries()) {
      k.lodestar.phase = 'out';
      k.lodestar.centre.set([12, 9, 6, 2][i], 0, 0);
    }
  }
  assert(host.kits[3].red.intercept(v(), v(1), 15, false));
  const [packet] = host.messages;
  assert.deepEqual([packet.by, packet.blue], [3, 2]);
  observer.magic.receive({ ...packet, blue: 3 });
  assert.equal(observer.magic.fusion.count, 0);
  observer.magic.receive(packet);
  for (const view of [host, observer]) {
    assert.equal(view.kits[3].purple.phase, 'flight');
    assert.deepEqual(view.kits.map(k => k.lodestar.phase), ['out', 'out', 'idle', 'out']);
    assert(view.kits[2].spells.released);
  }
});

test('one Fire bolt lights the nearest other funnel, then a third wizard puts it out', t => {
  const { magic, kits, messages } = room(t);
  const vortex = z => ({ x: 0, y: 0, z, H: 10, r0: 1, r1: 2, lx: 0, lz: 0 });
  for (const [i, z] of [10, 5, 2].entries()) {
    const tw = kits[i].twister;
    tw.base.z = z;
    tw.phase = 'live';
    tw.down = true;
    tw.temper(0, vortex(z), .1);
  }
  assert(kits[2].spells.firewind({ p: v(0, 1), v: v(0, 0, 120), big: 1 }, .1));
  for (const { twister: tw } of kits) if (tw.down) tw.fire = tw.temper(0, vortex(tw.base.z), .1);
  magic.tick(.1);
  assert.deepEqual(messages.map(m => [m.i, m.change]), [[1, 'lit']]);
  kits[3].spells.cast = { pour: 'frost', target: v(0, 0, 5), spread: 1 };
  magic.tick(.1);
  assert.deepEqual(messages.map(m => [m.i, m.change]), [[1, 'lit'], [1, 'cold']]);
});
