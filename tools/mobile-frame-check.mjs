import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrameBudget } from '../src/frame-budget.js';

function fixture() {
  const b = createFrameBudget();
  function play(ms, n, active=true) {
    let shifts = 0;
    for (let i = 0; i < n; i++) shifts += +b.sample(ms,active);
    return shifts;
  }
  return {b,play};
}
test('No reallocations on menus, rotation gap or isolated stutter', () => {
  const {b,play} = fixture();
  assert.equal(play(50,250,false),0);
  assert.equal(play(33.3,200),0);
  assert.equal(play(410,1),0);
  assert.equal(play(33.3,200),0);
  assert.equal(play(1300,1),0);
  assert.equal(b.level,2);
});
test('Two distinct steps on narrow and wide phones under sustained pressure, then recover slowly',()=>{
  for (const [w,h] of [[932,347],[430,739],[640,320],[1366,768]]) {
    const {b,play} = fixture();
    const ratio = () => b.ratio(w,h,3);
    play(30,100);
    const start = ratio();
    assert.equal(play(50,47),1);
    const medium = ratio();
    assert(medium < start);
    assert.equal(play(50,50),1);
    assert(ratio() < medium);
    assert.equal(b.level,0);
    assert.equal(play(16.7,550),0);
    assert.equal(play(16.7,2000),3);
    assert(ratio() > start);
    assert(b.ratio(w,h,1)<=1);
    assert.equal(play(33.3,125),1);
    assert.equal(b.level,2);
  }
});

test('Phone resolution waits through the opening sprint and recovers from an expensive upgrade', () => {
  const budget = createFrameBudget({ favorMotion: true });
  const run = (n, ms) => { for (let i = 0; i < n; i++) budget.sample(ms, true); };
  run(900, 16.7);
  assert.equal(budget.level, 2);
  run(600, 16.7);
  assert.equal(budget.level, 3);
  run(58, 40);
  assert.equal(budget.level, 2);
});

test('Touch Performance preserves capped displays and keeps headroom after a fast window', () => {
  function play(b, ms, frames) {
    let shifts = 0;
    for (let i = 0; i < frames; i++) shifts += +b.sample(ms, true);
    return shifts;
  }
  const capped = createFrameBudget({ favorMotion: true });
  assert.equal(play(capped, 33.33, 800), 0);
  const desktop = createFrameBudget();
  play(desktop, 20, 320);
  assert.equal(play(desktop, 31, 350), 0);
  const touch = createFrameBudget({ favorMotion: true });
  assert.equal(play(touch, 20, 320), 0);
  assert.equal(play(touch, 30, 170), 1);
  assert.equal(touch.level, 1);
  assert.equal(play(touch, 28, 600), 0);
  assert.equal(play(touch, 34, 160), 1);
  assert.equal(touch.level, 0);
  assert.equal(play(touch, 16.7, 450), 0);
  assert.equal(play(touch, 16.7, 3100), 3);
  assert.equal(touch.level, 3);
});

test('Boss resolution reserves headroom through the entrance and only chases a proven fast rate', () => {
  const run = (budget, n, ms) => {
    for (let i = 0; i < n; i++) budget.sample(ms, true);
    return budget.level;
  };
  const capped = createFrameBudget({ boss: true });
  assert.equal(run(capped, 900, 33.33), 2);
  const phone = createFrameBudget({ boss: true });
  assert.equal(run(phone, 1800, 16.7), 2);
  assert.equal(run(phone, 160, 23), 1);
  assert.equal(run(phone, 1050, 21), 1);
  assert.equal(run(phone, 5000, 16.7), 3);
  assert.equal(run(phone, 160, 21), 2);
});
