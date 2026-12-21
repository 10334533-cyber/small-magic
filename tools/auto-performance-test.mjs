// node --test tools/auto-performance-test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { remembersPerformance, rememberPerformance, forgetPerformance, slowStartup, watchLow } from '../src/auto-performance.js';

test('Low needs four consecutive slow windows and ignores short stalls', () => {
  const w = watchLow();
  for (let i = 0; i < 600; i++) assert(!w.sample(i % 100 ? 16 : 300));
  w.reset();
  for (let i = 0; i < 150; i++) assert(!w.sample(40)); // exactly three windows
  for (let i = 0; i < 80; i++) assert(!w.sample(25)); // 40 FPS
  for (let i = 0; i < 199; i++) assert(!w.sample(40));
  assert(w.sample(40));
  w.reset();
  for (let i = 0; i < 225; i++) assert(!w.sample(34));
  assert(!w.sample(700));
  for (let i = 0; i < 180; i++) assert(!w.sample(34));
});

test('A busy launch needs confirmation while still eligible', async () => {
  let eligible = true;
  const run = (times, gap = () => {}) => slowStartup(() => eligible, () => times.shift(), gap);
  assert(!await run([25, 60]));
  assert(!await run([39, 17]));
  assert(await run([26, 32]));
  assert(!await run([40, 45], () => { eligible = false; }));
  assert(!await run([40, 45]));
});

test('Decisions are temporary, independent and can be reset even if storage is limited', () => {
  const storage = new Map();
  const usable = { getItem: k => storage.get(k), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) };
  const blocked = { getItem() { throw Error() }, setItem() { throw Error() } };
  const before = ['localStorage', 'sessionStorage'].map(k => Object.getOwnPropertyDescriptor(globalThis,k));
  const day = 86400000, start = 1000;
  try {
    Object.defineProperty(globalThis, 'localStorage', {value:blocked, configurable:true});
    Object.defineProperty(globalThis, 'sessionStorage', {value:usable, configurable:true});
    assert(rememberPerformance('bellwater', 'startup', start));
    assert(rememberPerformance('erebus', 'play', start));
    assert(!remembersPerformance('hyperion', start));
    assert(!remembersPerformance('meadow', start));
    assert(remembersPerformance('bellwater', start));
    assert(!remembersPerformance('bellwater', start + day));
    assert(remembersPerformance('erebus', start + day));
    assert(!remembersPerformance('erebus', start + 7 * day));
    forgetPerformance('erebus');
    assert(!remembersPerformance('erebus', start));
    assert(remembersPerformance('bellwater', start));
    forgetPerformance();
    assert.equal(storage.size, 0);
    Object.defineProperty(globalThis, 'sessionStorage', {value:blocked});
    assert(!rememberPerformance('bellwater','play',start));
    assert(!remembersPerformance('bellwater',start));
  } finally {
    ['localStorage', 'sessionStorage'].forEach((k,i) => {
      if (before[i]) Object.defineProperty(globalThis,k,before[i]);
      else delete globalThis[k];
    });
  }
});
