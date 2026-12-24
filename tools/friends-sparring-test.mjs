import assert from 'node:assert/strict';
import test from 'node:test';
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
  room.mend(0);
  assert.equal(target.chill, 0);
  assert.equal(target.hp, LIFE - 8);
  room.mend(0);
  room.mend(0);
  assert.equal(target.hp, LIFE);
  assert.equal(events.at(-1).event.healed, 2);
  assert.equal(room.mend(0), false);
  room.strike(0, LIFE, false);
  assert.equal(room.mend(0), false);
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
