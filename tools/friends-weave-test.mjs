// node --test tools/friends-weave-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, Scene } from 'three';
import { createWeave, gravityAt, gravityInRoom } from '../src/friends/weave.js';

globalThis.location = new URL('http://127.0.0.1/?sandbox');
const { createVermilion } = await import('../src/vermilion.js');
const v = (...a) => new Vector3(...a);
const bolt = (x, z, life = 0) => ({ p: v(x, 0, z), v: v(30, 0, 0), life, big: 0 });
const kit = () => ({
  spells: { bolts: [], lodestar: { phase: 'idle', centre: v(), radius: 1 },
    hole: { phase: 'idle', centre: v(), radius: .9, grip: .85 } },
  vermilion: { shots: [] },
  constellation: {
    shots: [],
    take(test) { this.shots = this.shots.filter(s => !test(s.p)); },
  },
});
function pair({ host, local, caster, ...options }) {
  const seats = (host ? [local, caster] : [caster, local]).map(kit => ({ kit }));
  seats.push(null, null);
  return createWeave({ host, mine: host ? 0 : 1, active: i => !!seats[i], seats, ...options });
}
function room(host = true, options = {}) {
  const local = kit(), caster = kit(), sent = [], marks = [], ruin = { ray: () => null };
  const fx = { spawn: o => marks.push(o) };
  const weave = pair({ host, local, caster, fx, ruin, send: m => sent.push(structuredClone(m)), ...options });
  return { weave, local, caster, sent, marks, ruin };
}
// First quadrant of the XZ plane, bounded at 15m.
const stroke = () => ({ eye: v(), n: v(0, -1, 0), e1: v(1, 0, 0), e2: v(0, 0, 1), theta: Math.PI / 2, reach: 15 });

test('Blue curves incoming fire, preserving launch speed and contributing a single contact', () => {
  const { weave, local, caster, sent } = room();
  const blue = local.spells.lodestar;
  blue.phase = 'out';
  const b = bolt(-8, 1.4);
  const cast = (kit, shot) => !!kit.spells.weave(shot, 1 / 30);
  assert.equal(cast(local, b), false); // outgoing
  assert.equal(b.v.z, 0);
  assert.equal(cast(caster, b), false);
  assert(b.v.z < 0);
  assert(Math.abs(b.v.length() - 30) < 1e-8);
  for (let i = 0; i < 15; i++) {
    b.p.addScaledVector(b.v, 1 / 30);
    if (cast(caster, b)) break;
  }
  assert.equal(weave.counts.blue, 1);
  assert.equal(weave.counts.bent, 1);
  assert.equal(sent.length, 1);
  blue.phase = 'after';
  assert.equal(gravityAt(local, v()), null);
  blue.phase = 'out';
  assert.equal(gravityAt(local, v(50, 0, 1)), null);
});

test('both clients see the same Vermilion spread even if an earlier lock was missed', () => {
  const fx = { spawn() {}, rnd: () => .001 };
  const copy = host => {
    const local = kit(), caster = kit();
    const red = (host ? local : caster).vermilion = createVermilion({ fx, air: { uniforms: {} }, scene: new Scene() });
    red.target = () => v(20, 0, 0);
    const weave = pair({ host, local, caster, fx });
    return { red, weave };
  };
  const a = copy(true), b = copy(false);
  a.red.shoot(v(), v(1, 0, 0));
  for (const c of [a, b]) c.red.shoot(v(), v(1, 0, 0), { n: 2 });
  assert.notDeepEqual(a.red.shots[0].v, a.red.shots[1].v);
  assert.deepEqual(a.red.shots[1].v, b.red.shots[0].v);
  a.weave.dispose();
  assert.equal(a.red.scatter, undefined);
});

test('a charged Singularity swallows a real Vermilion shot crossing its entire core in one frame', () => {
  const local = kit(), caster = kit(), impacts = [], sent = [];
  local.spells.hole.phase = 'open';
  const fx = { spawn() {}, rnd: () => .001 };
  caster.vermilion = createVermilion({ fx, air: { uniforms: { uNow: { value: 1 } } }, scene: new Scene(),
    world: { aim: () => ({ none: true, dist: 100 }) }, ruin: { ray: () => null, blast: () => impacts.push('blast') } });
  caster.vermilion.hits = () => impacts.push('player');
  const weave = pair({ host: true, local, caster, fx, send: m => sent.push(m) });
  caster.vermilion.shoot(v(-2.5, 0, 0), v(1, 0, 0));
  caster.vermilion.update(.05, .05, v(0, 3, 6));
  assert.equal(caster.vermilion.count, 0);
  assert.equal(weave.counts.hole, 1);
  assert.equal(sent[0].n, 1);
  assert.equal(sent[0].spell, 'vermilion');
  assert.deepEqual(impacts, []);
});

test('Cleave tests the finite stroke, not its infinite plane, and expires', () => {
  let hill = false;
  const { weave, caster, local, sent, ruin } = room(true, { world: { aim: () => ({ none: !hill, dist: .3 }) } });
  const c = stroke();
  weave.cut(0, c);
  c.eye.set(0, 90, 0); // original is scratch storage owned by Cleave
  const crossing = (kit, x, z) => !!kit.vermilion.weave({ p: v(x, -2, z), v: v(0, 1, 0), t: .15, n: 3 }, .05, 100);
  assert(!crossing(local, 5, 5));
  assert(!crossing(caster, -5, 5));
  assert(!crossing(caster, 5, -5));
  assert(!crossing(caster, 12, 12));
  ruin.ray = () => .1;
  assert(!crossing(caster, 5, 5));
  ruin.ray = () => null;
  hill = true;
  assert(!crossing(caster, 5, 5));
  hill = false;
  assert(crossing(caster, 5, 5));
  assert.equal(sent[0].kind, 'cleave');
  assert.equal(sent[0].by, 1);
  weave.tick(.2);
  assert(!crossing(caster, 5, 5));
  weave.cut(1, stroke());
  assert(crossing(local, 5, 5));
  assert.equal(sent[1].by, 0);
  weave.reset();
  assert(!crossing(local, 5, 5));
  assert.equal(weave.counts.cleave, 0);
});

test('Cleave catches one moving star in a close volley, including on the peer', () => {
  const host = room(), guest = room(false);
  host.weave.cut(0, stroke());
  const shot = { p: v(4, -2, 4), t: .6 };
  assert(!host.caster.constellation.cut(shot, v(4, -1, 4))); // blocked short
  assert(host.caster.constellation.cut(shot, v(4, 2, 4)));
  const other = { p: v(5, -2, 4), t: .6 };
  guest.local.constellation.shots.push(other, shot);
  guest.weave.receive(host.sent[0]);
  assert.deepEqual(guest.local.constellation.shots, [other]);
  assert.equal(guest.weave.counts.cleave, 1);
  host.weave.dispose();
  assert.equal(host.caster.constellation.cut, null);
});

test('no queued Cleaves before pairing, and only surviving bolts can ignite Tornado', () => {
  let paired = false, lit = 0;
  const { weave, caster, local } = room(true, { ready: () => paired });
  weave.cut(0, stroke());
  paired = true;
  caster.spells.firewind = () => { lit++; return true; };
  assert(caster.spells.weave(bolt(3, 4), .03));
  assert.equal(lit, 1);
  local.spells.lodestar.phase = 'crush';
  assert(caster.spells.weave(bolt(-1.5, 0), .03));
  assert.equal(weave.counts.blue, 1);
  assert.equal(lit, 1);
});

test('host confirmation retires the matching shot, survives a same-frame release, and rejects stale events', () => {
  const host = room(), guest = room(false);
  host.caster.spells.hole.phase = 'open';
  assert(host.local.spells.weave(bolt(-1.6, 0), .05));
  const [m] = host.sent;
  host.weave.receive(m);
  assert.equal(host.weave.counts.hole, 1);
  guest.weave.receive({ ...m, axis: [0, NaN, 1] });
  assert.equal(guest.weave.counts.hole, 0);
  guest.weave.receive(m);
  guest.weave.receive(m);
  assert.equal(guest.weave.counts.hole, 1);
  const previous = bolt(3, 0, .32);
  guest.caster.spells.bolts.push(previous, bolt(-2, 0));
  guest.weave.tick(.03);
  assert.deepEqual(guest.caster.spells.bolts, [previous]);
  guest.weave.dispose();
  assert(!guest.local.vermilion.weave && !guest.caster.spells.weave);
});

function party(mine) {
  const seats = Array.from({ length: 4 }, () => ({ kit: kit(), ready: true }));
  const active = i => !!seats[i]?.ready;
  const sent = [];
  const weave = createWeave({
    seats, mine, active, host: !mine, fx: { spawn() {} }, send: m => sent.push(structuredClone(m)),
  });
  return { seats, active, sent, weave };
}

test('four wizards see the first actual well contact even when a stronger pull overlaps it', () => {
  const copies = [0, 1, 2, 3].map(party), host = copies[0];
  for (const { seats } of copies) {
    const hole = seats[1].kit.spells.hole;
    hole.phase = 'open';
    hole.centre.set(.75, 0, 0);
    seats[2].kit.spells.lodestar.phase = 'out';
    // An identical incoming bolt on each staff makes a seat mix-up visible.
    for (const { kit } of seats) kit.spells.bolts.push(bolt(-1.7, 0, .15));
  }
  const { seats, active, sent } = host;
  const shot = seats[3].kit.spells.bolts[0];
  assert.equal(gravityInRoom(seats, active, 3, shot.p, {}).kind, 'hole');
  assert.equal(gravityInRoom(seats, active, 3, v(-1, 0, 0), {}).kind, 'blue');
  assert.equal(gravityInRoom(seats, active, 1, shot.p, {}).kind, 'blue');
  assert(seats[3].kit.spells.weave(shot, .1));
  assert.equal(sent.length, 1);
  assert.equal(sent[0].kind, 'blue');
  assert.equal(sent[0].by, 3);
  for (const copy of copies.slice(1)) {
    for (const by of [null, '3', -1, 4, 2.5]) copy.weave.receive({ ...sent[0], by });
    copy.weave.receive(sent[0]);
    copy.weave.receive(sent[0]);
    assert.equal(copy.weave.counts.blue, 1);
    assert.deepEqual(copy.seats.map(s => s.kit.spells.bolts.length), [1, 1, 1, 0]);
  }
  for (const copy of copies) copy.weave.dispose();
});

test('one blade cuts all three other casts, and cannot follow a replacement wizard', () => {
  const { seats, weave, sent } = party(0);
  const crossing = i => !!seats[i].kit.vermilion.weave({
    p: v(5, -2, 5), v: v(0, 1, 0), t: .15, n: 3,
  }, .05, 100);
  weave.cut(3, stroke());
  assert(!crossing(3));
  assert(crossing(1));
  assert(seats[2].kit.constellation.cut({ p: v(4, -2, 4), t: .6 }, v(4, 2, 4)));
  assert(seats[0].kit.spells.weave(bolt(-.9, 4), .05));
  assert.deepEqual(sent.map(m => [m.by, m.spell]), [[1, 'vermilion'], [2, 'constellation'], [0, 'fire']]);
  const previous = seats[3].kit;
  seats[3] = null;
  weave.attach(3);
  assert(!previous.spells.weave && !previous.vermilion.weave && !previous.constellation.cut);
  for (const by of [null, 3, 4, -1]) weave.cut(by, stroke());
  seats[3] = { kit: kit(), ready: false };
  weave.attach(3);
  seats[3].kit.spells.hole.phase = 'open';
  weave.cut(3, stroke());
  assert(!seats[1].kit.spells.weave(bolt(-1.6, 0), .05));
  seats[3].ready = true;
  assert(!crossing(1));
  assert(seats[1].kit.spells.weave(bolt(-1.6, 0), .05));
  assert.equal(sent[3].kind, 'hole');
  weave.dispose();
  assert(seats.every(s => !s.kit.vermilion.scatter));
});

test('late guest launches can be retired on a third screen, but pending hits cannot cross a rejoin', () => {
  const { seats, weave } = party(3);
  const packet = { op: 'weave', serial: 1, by: 2, kind: 'blue', spell: 'fire', age: .03, p: [0,0,0], axis: [1,0,0] };
  weave.receive(packet);
  seats[2].kit.spells.bolts.push(bolt(-1, 0));
  weave.tick(.02);
  assert.equal(seats[2].kit.spells.bolts.length, 0);
  weave.receive({ ...packet, serial: 2 });
  seats[2] = { kit: kit(), ready: true };
  weave.attach(2);
  seats[2].kit.spells.bolts.push(bolt(-1, 0));
  weave.tick(.02);
  assert.equal(seats[2].kit.spells.bolts.length, 1);
  weave.dispose();
});

test('the four Vermilion clip streams are distinct and repeatable across browsers', () => {
  const samples = ({ seats }) => seats.flatMap(({ kit }) =>
    Array.from({ length: 11 }, (_, n) => kit.vermilion.scatter(n)()));
  const a = party(0), b = party(3);
  assert.equal(new Set(samples(a)).size, 44);
  assert.deepEqual(samples(a), samples(b));
  a.weave.dispose();
  b.weave.dispose();
});
