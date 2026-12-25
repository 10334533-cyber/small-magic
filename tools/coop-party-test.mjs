// node tools/coop-party-test.mjs
import assert from 'node:assert/strict';
import { createParty, nearestDowned } from '../src/coop/party.js';

function launch(ids) {
  const p = createParty();
  for (const seat of ids) {
    assert(p.join(seat, 'Wizard ' + seat));
    assert(p.ready(seat, true));
  }
  assert(p.start());
  return p;
}
const wizard = (p, seat) => p.snapshot().players.find(w => w.seat === seat);

{
  const p = createParty();
  assert.equal(p.snapshot().phase, 'waiting');
  for (const seat of [-1, .5, 4, 5, '1', null]) assert.equal(p.join(seat, 'invalid'), false);
  assert(!p.ready(0, true));
  assert(!p.start());
  p.join(0, 'Host');
  p.ready(0, true);
  assert(!p.start());
  p.join(3, 'Guest');
  assert(!p.start());
  assert(!p.hurt(0, 30));
  assert(!p.time(3));
  p.ready(3, true);
  p.leave(3);
  p.join(3, 'Guest');
  assert(!p.start());
  p.ready(3, true);
  p.join(3, 'Guest');
  assert(p.start());
  assert(!p.start());
  assert(!p.ready(3, false));
  assert.equal(p.snapshot().maxBoss, 1700);
  assert.equal(p.snapshot().target, 0);
  assert(!p.join(2, 'Spectator'));
  assert(!p.time(2));
  assert(!p.hurt(2, 5));
  assert(!p.aggro(2, 8));
  assert(!p.hurt(3, NaN));
  assert(!p.hurt(3, -3));
  assert(p.hurt(3, 20.5));
  wizard(p, 3).hp = 0;
  assert.equal(wizard(p, 3).hp, 79.5);
  p.leave(3);
  assert.equal(wizard(p, 3), undefined);
  assert(!p.time(3));
  assert.equal(p.snapshot().maxBoss, 1700);
  p.join(3, 'Returning');
  assert.equal(wizard(p, 3).hp, 79.5);
  assert(p.hurt(3, 200));
  p.leave(3);
  p.join(3, 'Returning');
  assert.equal(wizard(p, 3).hp, 0);
  assert(!p.time(3));
  assert(!p.hurt(3, 20));
  assert(p.hurt(0, 100));
  assert.equal(p.snapshot().phase, 'lost');
  assert(!p.win());
  p.update(8, []);
  assert.equal(p.snapshot().phase, 'lost');
}

{
  const p = launch([0, 2, 3]);
  assert.equal(p.snapshot().maxBoss, 2400);
  assert(p.hurt(0, 100));
  assert.equal(p.snapshot().target, 2);
  p.leave(2);
  assert.equal(p.snapshot().target, 3);
  p.leave(3);
  assert.equal(p.snapshot().phase, 'lost');
  p.join(3, 'Returning');
  assert.equal(p.snapshot().phase, 'lost');
}

{
  const p = launch([0, 1, 2, 3]);
  assert.equal(p.snapshot().maxBoss, 3100);
  assert(p.aggro(3, 200));
  p.update(5.9);
  assert.equal(p.snapshot().target, 0);
  p.update(.1);
  assert.equal(p.snapshot().target, 3);
  const seen = new Set();
  for (let i = 0; i < 8; ++i) {
    p.aggro(3, 100);
    p.aggro(1, 100);
    p.update(6);
    seen.add(p.snapshot().target);
  }
  assert.equal(seen.size, 4);
  assert(p.win());
  assert(!p.time(0));
  assert(!p.hurt(0, 100));
  assert.equal(p.snapshot().phase, 'won');
}

{
  const p = launch([0, 2, 3]);
  const f = [{p: [0, 0, 0]}, null, {p: [4, 0, 0], revive: true}, {p: [1, 0, 0], revive: true}];
  p.hurt(0, 110);
  assert.equal(nearestDowned(p.snapshot().players, f, 2), 0);
  p.update(1.5, f);
  assert.equal(wizard(p, 0).revive, .5);
  f[2].p[1] = 1;
  assert.equal(nearestDowned(p.snapshot().players, f, 2), -1);
  p.update(1.5, f);
  assert.equal(wizard(p, 0).revive, .5); // helper changed
  p.hurt(3, 2);
  assert.equal(wizard(p, 0).revive, 0);
  p.update(1.5, f);
  f[3].revive = false;
  p.update(.01, f);
  assert.equal(wizard(p, 0).revive, 0);
  f[3].revive = true;
  p.update(1.5, f);
  p.leave(3);
  assert.equal(wizard(p, 0).revive, 0);
  p.join(3, 'Wizard 3');
  p.hurt(2, 110);
  assert.equal(nearestDowned(p.snapshot().players, f, 3), 0);
  assert(p.time(3));
  assert(!p.hurt(3, 200));
  for (let i = 0; i < 180; ++i) p.update(1/60, f);
  assert.equal(wizard(p, 0).hp, 40);
  assert.equal(wizard(p, 0).revive, 0);
  assert.equal(wizard(p, 2).hp, 0);
  assert.equal(nearestDowned(p.snapshot().players, f, 3), 2);
  assert(!p.time(0));
  p.update(1, f);
  assert.equal(p.snapshot().frozen, 0);
  p.update(25.9);
  assert(!p.time(0));
  p.update(.1);
  assert.equal(p.snapshot().cooldown, 0);
  assert(p.time(0));
  assert(!p.time(3));
  assert.equal(p.snapshot().frozen, 4);
  assert.equal(p.snapshot().cooldown, 30);
  assert(p.win());
  assert.equal(p.snapshot().frozen, 0);
}

{
  for (const bad of [0, -1, NaN, Infinity, null, '2200']) assert.throws(() => createParty(bad), RangeError);
  const p = createParty(2200);
  assert.equal(p.snapshot().maxBoss, 2200);
  assert(!p.reset());
  for (const [seat, hp] of [2200, 3740, 5280, 6820].entries()) {
    p.join(seat, 'Wizard ' + seat);
    p.ready(seat, true);
    assert.equal(p.snapshot().maxBoss, hp);
  }
  assert(p.start());
  assert(!p.reset());
  p.update(6.2, [], true);
  assert.equal(p.snapshot().target, 0);
  p.aggro(3, 250);
  p.update(.1, [], true);
  assert.equal(p.snapshot().target, 0);
  p.update(.1, [], false);
  assert.equal(p.snapshot().target, 3);
  p.update(7, [], true);
  p.hurt(3, 100);
  assert.equal(p.snapshot().target, 1);
  p.update(.1, [], true);
  p.leave(1);
  assert.equal(p.snapshot().target, 2);
  assert.equal(p.snapshot().maxBoss, 6820);
  p.hurt(2, 110);
  p.hurt(0, 110);
  assert.equal(p.snapshot().phase, 'lost');
  assert(p.reset());
  assert(!p.reset());
  assert.deepEqual(p.snapshot(), {
    phase: 'waiting', maxBoss: 5280, frozen: 0, cooldown: 0, target: -1,
    players: [0, 2, 3].map(seat => ({
      seat, name: 'Wizard ' + seat, hp: 100, ready: false, revive: 0,
    })),
  });
  assert(!p.start());
  for (const seat of [0, 2, 3]) p.ready(seat, true);
  assert(p.start());
  assert.equal(p.snapshot().target, 0);
  assert(p.win());
}

{
  // Patch can reuse a seat immediately and reassign a returning participant.
  const p = createParty(2200);
  assert(p.join(0, 'Host', 'creator'));
  assert(p.join(1, 'Guest', 'wizard'));
  p.ready(0, true);
  p.ready(1, true);
  assert(!p.join(2, 'Duplicate', 'wizard'));
  assert(p.start());
  p.hurt(1, 49);
  p.leave(1);
  assert(!p.join(1, 'Guest', 'newcomer'));
  assert.equal(wizard(p, 1), undefined);
  assert(!p.hurt(1, 2));
  assert(!p.time(1));
  assert(!p.aggro(1, 80));
  assert(p.join(3, 'Returned', 'wizard'));
  assert.equal(wizard(p, 3).hp, 51);
  assert.equal(wizard(p, 3).name, 'Returned');
  assert.equal(p.snapshot().maxBoss, 3740);
  assert(!p.join(2, 'Leaving spectator', 'leaver'));
  assert(p.leave(2));
  p.hurt(0, 100);
  const f = [{p:[0, 0, 0]}, {p:[0, 0, 0], revive:true}, null, {p:[0, 0, 0], revive:true}];
  p.update(1.5, f);
  assert.equal(wizard(p, 0).revive, .5);
  assert(p.time(3));
  assert(p.win());
  assert(p.reset());
  assert.equal(p.snapshot().cooldown, 0);
  assert.equal(p.snapshot().maxBoss, 5280);
  assert.equal(wizard(p, 0).revive, 0);
  assert.equal(wizard(p, 0).hp, 100);
  assert.equal(wizard(p, 3).hp, 100);
  assert.equal(wizard(p, 2), undefined);
  p.ready(0, true);
  p.ready(3, true);
  assert(!p.start());
  p.ready(1, true);
  assert(p.start());
  assert(p.hurt(1, 2));
  assert(p.time(0));
}

{
  // A disconnected wizard cannot contribute to a revive through stale input.
  const p = launch([0, 1, 2, 3]);
  const f = [0, 1, 2, 3].map(x => ({p:[x, 0, 0], revive:true}));
  p.hurt(0, 100);
  p.hurt(3, 100);
  p.update(1, f);
  assert.equal(wizard(p, 0).revive, 1 / 3);
  assert.equal(wizard(p, 3).revive, 1 / 3);
  p.leave(1);
  assert.equal(wizard(p, 0).revive, 0);
  p.update(2, f);
  assert.equal(wizard(p, 3).hp, 40);
  assert.equal(wizard(p, 0).hp, 0);
  p.update(1, f);
  assert.equal(wizard(p, 0).revive, 1 / 3);
  p.leave(0);
  p.join(0, 'Returned');
  assert.equal(wizard(p, 0).revive, 0);
  f[0].p[0] = 8;
  p.update(3, f);
  assert.equal(wizard(p, 0).hp, 0);
  f[0].p[0] = 6;
  p.update(3, f);
  assert.equal(wizard(p, 0).hp, 40);
}

{
  const p = launch([0,1,3]);
  p.hurt(1, 100);
  p.time(3);
  assert(!p.reset()); // A retry alone cannot cancel a fight.
  assert(p.reset(true));
  const { phase, players, frozen, cooldown, target } = p.snapshot();
  assert.deepEqual([phase, frozen, cooldown, target], ['waiting',0,0,-1]);
  assert.deepEqual(players.map(p => p.seat), [0,1,3]);
  assert(players.every(p => p.hp === 100 && !p.ready));
}

console.log('Boss party passed. Scaling, targeting, seat recovery, spectators, shared Time, revive, wipe and rematches.');
