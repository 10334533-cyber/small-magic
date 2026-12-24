import assert from 'node:assert/strict';
import test from 'node:test';
import { createDuo, DIAL, LIFE, WARD } from '../src/friends/duo.js';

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

test('two frontal dials absorb hits, rear hits bypass them, recharge takes time', () => {
  const history = [], room = createDuo(m => history.push(m));
  const s = room.seats[1];
  room.set(true);
  room.protect(1, true);
  room.strike(1, DIAL, true, [2, 3, 4], true);
  assert.equal(s.ward, DIAL);
  assert.equal(s.bound, 0);
  assert.equal(history.at(-1).event.push, null);
  room.strike(1, 10, false);
  assert.equal(s.hp, LIFE - 10);
  room.strike(1, DIAL + 5, true);
  assert.equal(s.hp, LIFE - 15);
  assert.equal(s.ward, 0);
  room.protect(1, true);
  assert.equal(s.guard, false);
  room.tick(2.9);
  assert.equal(s.ward, 0);
  room.tick(.2);
  assert.equal(s.ward, WARD);
  assert.equal(history[0].seats[1].hp, LIFE);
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
