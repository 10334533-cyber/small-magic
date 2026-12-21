import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameBudget } from '../src/frame-budget.js';

function fixture(boss = false) {
  const budget = createFrameBudget({ desktop: true, boss });
  function play(seconds, ms = 1000 / 60, active = true) {
    const changes = [];
    const frames = Math.round(seconds * 1000 / ms);
    for (let i = 0; i < frames; i++) {
      const before = budget.level;
      if (budget.sample(ms, active)) changes.push(budget.level);
      else assert.equal(budget.level, before);
    }
    return changes;
  }
  return { budget, play };
}

test('Desktop scales scene pixels on laptops, high-DPI and ultrawide displays', () => {
  const { budget, play } = fixture();
  function check(level, width, density) {
    assert.equal(budget.level, level);
    for (const [w, h] of [[1920, 1080], [3840, 2160], [3440, 1440]]) {
      const ratio = budget.ratio(w, h, 2);
      assert.equal(Math.round(w * h * ratio ** 2), width ** 2 * 9 / 16);
    }
    assert.equal(budget.ratio(1024, 576, 2), density);
    assert.equal(budget.ratio(1024, 576, 1), Math.min(1, density));
  }
  check(2, 1280, 1);
  assert.deepEqual(play(5, 20), [1]);
  check(1, 1120, .875);
  assert.deepEqual(play(10, 20), [0]);
  check(0, 960, .75);
  assert.deepEqual(play(60), [1, 2, 3]);
  check(3, 1600, 1.25);
});

test('Menus, invalid intervals, resume gaps and isolated stutters do not cause resizing', () => {
  const { budget, play } = fixture();
  assert.deepEqual(play(30, 60, false), []);
  for (const ms of [0, -1, NaN, Infinity, 1200]) {
    assert.equal(budget.sample(ms, true), false);
    assert.deepEqual(play(1, 50), []);
  }
  assert.deepEqual(play(3), []);
  assert.equal(budget.sample(480, true), false);
  assert.deepEqual(play(4), []);
  assert.equal(budget.level, 2);
});

test('Sustained missed frames lower detail even on a fast display, with slow recovery', () => {
  const { budget, play } = fixture();
  assert.deepEqual(play(5), []);
  // Every fourth frame misses a refresh at 60 Hz, with no 36 ms stalls.
  for (let i = 0; i < 50; i++) {
    for (const ms of [16.7, 16.7, 16.7, 33.3]) budget.sample(ms, true);
  }
  assert.equal(budget.level, 1);
  assert.deepEqual(play(8, 19), []);
  assert.deepEqual(play(3, 40), [0]);
  assert.deepEqual(play(10), []);
  assert.deepEqual(play(10), [1]);
  assert.deepEqual(play(40), [2, 3]);
  assert.deepEqual(play(4, 19), [2]);
});

test('A steady 30 FPS cap gets one trial step and keeps the last step for real stalls', () => {
  const { play } = fixture();
  assert.deepEqual(play(30, 1000 / 30), [1]);
  assert.deepEqual(play(4, 50), [0]);
  const fast = fixture();
  assert.deepEqual(fast.play(5), []);
  assert.deepEqual(fast.play(8, 1000 / 30), [1, 0]);
});

test('A PC that only holds 60 at the lower tier avoids frequent expensive retries', () => {
  const { play } = fixture();
  assert.deepEqual(play(18), [3]);
  assert.deepEqual(play(4, 22), [2]);
  assert.deepEqual(play(50), []);
  assert.deepEqual(play(20), [3]);
});

test('A boss entrance takes longer to earn the top tier', () => {
  const normal = fixture(), boss = fixture(true);
  assert.deepEqual(normal.play(20), [3]);
  assert.deepEqual(boss.play(20), []);
  assert.deepEqual(boss.play(15), [3]);
  assert.deepEqual(boss.play(4, 20), [2]);
});
