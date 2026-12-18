// Run with node tools/vale-time-history.mjs. Exercise real Time controls against
// two bodies. The second body can have a residual pose outside the sparse log.
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { createTime } from '../src/time.js';

function check(mode) {
  let restored = 0, cut = null;
  const pos = new Float32Array(6), rot = new Float32Array([0,0,0,1, 0,0,0,1]);
  const memory = {
    native: mode !== 'fallback', count: 2, pos, rot, breaks: [], trees: () => [],
    cuts: () => cut, setCuts(v) { cut = v; },
    rewindBuildings() { restored++; pos.fill(0); },
    restore() {},
  };
  const spell = { memory: () => ({}), phase: 'idle' };
  const clock = createTime({
    air: { uniforms: {} }, world: { state: { N: 1, data: new Float32Array(4) }, trees: [], ground: () => 0 },
    fire: { memory: { heat: new Float32Array(1), fuel: new Float32Array(1), reach: new Float32Array(1) } }, ruin: { memory },
    blast: spell, hole: spell, twister: spell, scene: new Scene(),
  });
  if (mode === 'reset' || mode === 'clear') {
    clock.forget(.01, mode === 'reset');
    clock.after(.05);
  }
  if (mode === 'expired') {
    // Charge a discarded cut against the real history limit without
    // allocating 140 MB. The surviving journal begins after the first move.
    cut = { bytes: 141e6 };
    pos[0] = 3;
    clock.after(.05);
    cut = null;
    pos[0] = 4;
    clock.after(.05);
  }
  for (let i = 1; i <= 30; i++) {
    pos[0] = i + 4;
    clock.after(.05);
  }
  clock.hold(true, .6, new Vector3());
  assert.equal(clock.phase, 'back');
  pos[3] = 7;
  for (let i = 0; i < 300 && clock.entries; i++) {
    clock.before(1/30);
    if (mode === 'partial' && clock.entries < 20) break;
  }
  assert.equal(clock.entries === 0, mode !== 'partial');
  clock.end();
  const pristine = mode === 'reset' || mode === 'start';
  assert.equal(restored, +pristine, mode);
  assert.equal(pos[3], pristine ? 0 : 7, mode);
  if (mode === 'partial') assert(pos[0] > 4 && pos[0] < 34);
  else assert.equal(pos[0], mode === 'expired' ? 4 : 0, mode);
}
for (const scenario of ['start','reset','partial','expired','clear','fallback']) check(scenario);
console.log('Time passed full, reset, partial, expired, manual clear and fallback histories.');
