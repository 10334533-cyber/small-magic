// node --test tools/mobile-device-check.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { isMobileDevice, mobileAuto, savedSettings, touchBossRoute } from '../src/mobile-device.js';

test('phones and tablets use mobile controls regardless of an attached pointing device', () => {
  for (const nav of [
    { userAgent: 'iPhone; CPU iPhone OS', maxTouchPoints: 5 },
    { userAgent: 'Mozilla/5.0 (iPad; CPU OS 18)' },
    { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', platform: 'MacIntel', maxTouchPoints: 5 },
    { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7)', maxTouchPoints: 5 },
    { userAgentData: { mobile: true } },
  ]) assert.equal(isMobileDevice(nav, false), true);
  assert.equal(isMobileDevice({ userAgent: 'Android' }, true), true);
});

test('desktop touchscreens, coarse pointing devices and non-browser builds keep desktop behaviour', () => {
  for (const nav of [
    undefined,
    { userAgent: 'Windows NT 10.0; Win64; x64; Touch', maxTouchPoints: 10 },
    { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X)', platform: 'MacIntel', maxTouchPoints: 0 },
    { userAgent: 'Linux x86_64', maxTouchPoints: 5 },
    { userAgentData: { mobile: false }, maxTouchPoints: 10 },
  ]) for (const coarse of [false, true]) assert.equal(isMobileDevice(nav, coarse), false);
});

test('only single-player fights opt into mobile boss controls', () => {
  for (const boss of ['boss', 'boss=sun', 'boss=night']) {
    const route = 'sandbox&' + boss + '&level=normal';
    assert(touchBossRoute(new URLSearchParams(route), true));
    assert(!touchBossRoute(new URLSearchParams(route), false));
    for (const other of ['touch=0', 'versus', 'arena', 'hands', 'royale', 'drill', 'capture', 'patch-test', 'moves', 'nowizard'])
      assert(!touchBossRoute(new URLSearchParams(route + '&' + other), true));
  }
  for (const route of ['', 'sandbox', 'boss', 'sandbox&boss=unknown'])
    assert(!touchBossRoute(new URLSearchParams(route), true));
});

test('Auto gets the optimized preset, explicit choices survive and storage can be unavailable', () => {
  assert.deepEqual(savedSettings(), {});
  const sandbox = new URLSearchParams('?sandbox');
  for (const setting of [undefined, 'auto']) assert.equal(mobileAuto(sandbox, setting), true);
  for (const setting of ['medium', 'high', 'low', 'lowest', 'lowest-small'])
    assert.equal(mobileAuto(sandbox, setting), false);
  for (const query of ['q=low', 'qv=samples:2', 'quality=high'])
    assert.equal(mobileAuto(new URLSearchParams(query), 'auto'), false);
});
