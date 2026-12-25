// After a local build: node tools/coop-erebus-check.mjs [--four] [--shots] [--full] [--swap]
// --full adds a lightning attack, a controlled jump to the false death, and an in-place retry.
import assert from 'node:assert/strict';
import { runBossCheck, choose, cast } from './coop-browser.mjs';

// Turn the player toward Erebus. The real spell input, travel, hit detection
// and damage callbacks are used on the guest with no debug damage to the boss.
async function aim(p) {
  await p.evaluate(() => {
    const { walker: w, nightFight: night } = lab;
    const { x, y, z } = night.me, dx = x - w.feet.x, dz = z - w.feet.z;
    w.yaw = Math.atan2(dx, dz);
    w.pitch = Math.atan2(w.feet.y + 1.66 - y - 1.15 * night.rules.tall * night.size, Math.hypot(dx, dz));
    return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

await runBossCheck('night', async ({ leader, friend, maxBoss, each, check, capture, step, rematch }) => {
  step('Host falls and the guest takes over during the entrance');
  // One controlled incoming blow through Erebus's actual guard and damage path.
  await leader.evaluate(() => lab.nightFight.guard.hit(600, 'moon'));
  await check(() => lab.coop.data.players[0].hp === 0 && lab.coop.data.target === 1);
  await friend.keyboard.down('KeyF');
  try {
    await check(() => lab.coop.data.players[0].revive > .05);
    await capture('rescue');
    await check(() => lab.coop.data.players[0].hp === 40 && lab.coop.data.phase === 'fight');
    assert.equal(await leader.evaluate(() => lab.bossHud.you), 40);
  } finally { await friend.keyboard.up('KeyF'); }

  step('Move guest and verify every player sees the movement and arrival');
  const start = await friend.evaluate(() => lab.walker.feet.toArray());
  await friend.keyboard.down('KeyD');
  try {
    await check(([x, , z]) => {
      const f = lab.coop.frames[1];
      return f && Math.hypot(f.p[0] - x, f.p[2] - z) > 1;
    }, start);
  } finally { await friend.keyboard.up('KeyD'); }

  await choose(friend, 4, 'chains');
  await each(p => p.waitForFunction(() => {
    const n = lab.nightFight;
    return n.met && n.me.shown && n.state !== 'enter' && n.state !== 'away';
  }, null, { timeout: 60000 }));
  step('Guest binds Erebus with Chains');
  await aim(friend);
  await cast(friend);
  await check(() => lab.nightFight.state === 'bound' && lab.nightFight.bound.on);
  await check(hp => lab.bossHud.boss === hp, maxBoss - 50);
  const poses = await each(p => p.evaluate(() => {
    const { x, z } = lab.nightFight.me;
    return [x, z];
  }));
  for (const [x, z] of poses) {
    assert(Math.hypot(x - poses[0][0], z - poses[0][1]) < .25, 'bound Erebus is misplaced ' + JSON.stringify(poses));
  }
  await capture('chains');

  step('Single guest Vermilion against the bound boss');
  await choose(friend, 3, 'vermilion');
  await aim(friend);
  await cast(friend);
  await friend.waitForFunction(() => lab.vermilion.left < lab.vermilion.clip && !lab.vermilion.count);
  await check(hp => lab.bossHud.boss === hp, maxBoss - 60);

  step('Remote seven-layer shield absorbs a controlled bolt and returns it');
  const layers = n => check(expected => {
    const shield = lab.coop.seat === 1 ? lab.nightFight.guard : lab.coop.wizards.seats[1]?.kit.shield;
    return shield?.up && shield.n === expected;
  }, n);
  await friend.mouse.down({ button: 'right' });
  try {
    await layers(7);
    await friend.waitForFunction(() => lab.nightFight.guard.win === 0);
    await friend.evaluate(() => lab.nightFight.guard.hit(12, 'bolt'));
    await layers(6);
    await capture('guard');
  } finally { await friend.mouse.up({ button: 'right' }); }
  await check(hp => lab.bossHud.boss === hp && lab.coop.data.players[1].hp === 100, maxBoss - 90);
  const health = await each(p => p.evaluate(() => lab.bossHud.boss));
  assert(health.every(hp => hp === maxBoss - 90), 'one chain bite, one shot, one shield return ' + health);
  await check(() => !lab.renderer.getContext().isContextLost());
  console.log('Boss HP %d → %d', maxBoss, health[0]);

  if (!process.argv.includes('--full') && !process.argv.includes('--swap')) return;
  step('Host queues actual lightning, all clients see its mark and the resulting wound');
  await leader.evaluate(() => lab.nightFight.again('bolt'));
  await check(() => lab.nightFight.marks.some(m => m.kind === 'bolt' && m.locked));
  const marks = await each(p => p.evaluate(() => {
    const mark = lab.nightFight.marks.find(m => m.kind === 'bolt' && m.locked);
    return mark && [mark.x, mark.z];
  }));
  assert(marks.every(m => m && Math.hypot(m[0] - marks[0][0], m[1] - marks[0][1]) < .5),
    'lightning strike zones diverged ' + JSON.stringify(marks));
  await check(() => lab.coop.data.players.some(p => p.hp < (p.seat ? 100 : 40)));

  step('Fast-forward into false death, wait for frenzy and finish');
  await leader.evaluate(() => lab.nightFight.again('dead'));
  await check(() => lab.nightFight.falls === 'lies' && lab.bossHud.boss === 1 && lab.coop.data.phase === 'fight');
  await check(hp => lab.nightFight.falls === 'frenzy' && Math.abs(lab.bossHud.boss - hp) < .01 &&
    lab.coop.data.phase === 'fight', maxBoss * .08);
  await leader.evaluate(() => lab.nightFight.again('final'));
  await check(() => lab.nightFight.ending >= 0 && lab.bossHud.boss === 0 && lab.coop.data.phase === 'won' &&
    document.querySelector('#coop-hud .cp-screen:not([hidden]) h1')?.textContent === 'Victory');
  await capture('victory');
  await each(async p => {
    assert(await p.evaluate(() => lab.wonIn < 0 && localStorage.getItem('small-magic.boss.night.normal') === null),
      'co-op must never write a solo best');
  });
  step('Retry restores both wizards and boss without a solo win');
  await rematch();
  await check(() => !lab.nightFight.falls && !lab.nightFight.bound.on && lab.nightFight.ending < 0 &&
    !lab.nightFight.guard.up && lab.nightFight.guard.have === 7);
});
