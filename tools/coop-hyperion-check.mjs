// After a local build: node tools/coop-hyperion-check.mjs [--four] [--shots] [--rescue] [--win] [--swap]
import assert from 'node:assert/strict';
import { runBossCheck, choose, cast } from './coop-browser.mjs';

await runBossCheck('sun', async ({ leader, friend, maxBoss, each, check, capture, step, rematch }) => {
  if (process.argv.includes('--rescue')) {
    step('Host falls to a controlled Hyperion shockwave, guest rescues them');
    await leader.evaluate(() => {
      // Put the boss's actual impact front under the host. It should miss the guest.
      const f = lab.walker.feet;
      Object.assign(lab.titanFight.ring, { on:true, x:f.x, y:f.y+1, z:f.z, t:0, speed:80,
        heart:1, far:1.7, harm:200, push:0, by:'blow' });
    });
    await check(() => lab.coop.data.players[0].hp === 0 && lab.coop.data.target === 1);
    await friend.keyboard.down('KeyF');
    try {
      await check(() => lab.coop.data.players[0].revive > .05);
      await capture('revive');
      await check(() => lab.coop.data.players[0].hp === 40 && lab.coop.data.phase === 'fight');
      assert.equal(await leader.evaluate(() => lab.bossHud.you),40);
    } finally { await friend.keyboard.up('KeyF'); }
  }
  step('Move guest and check every copy');
  const start = await friend.evaluate(() => lab.walker.feet.toArray());
  await friend.keyboard.down('KeyD');
  try {
    await check(([x, , z]) => {
      const f = lab.coop.frames[1];
      return f && Math.hypot(f.p[0] - x, f.p[2] - z) > 1;
    }, start);
  } finally { await friend.keyboard.up('KeyD'); }

  step('Guest stops time and host remains mobile');
  await choose(friend, 9, 'time');
  await cast(friend);
  await check(() => lab.coop.data.frozen > 0 && lab.coop.data.cooldown > 0);
  const positions = await each(p => p.evaluate(() => lab.titan.at));
  const pos = await leader.evaluate(() => lab.walker.feet.toArray());
  await leader.keyboard.down('KeyA');
  try {
    await leader.waitForFunction(([x, , z]) => Math.hypot(lab.walker.feet.x - x, lab.walker.feet.z - z) > .6, pos);
  } finally { await leader.keyboard.up('KeyA'); }
  await each(async (p, i) => {
    const stopped = await p.evaluate(at => lab.coop.data.frozen > 0 &&
      Math.hypot(lab.titan.at.x - at.x, lab.titan.at.z - at.z) < .2, positions[i]);
    assert(stopped, 'Hyperion moved while frozen on seat ' + i);
  });

  step('Guest aims Vermilion at the frozen boss');
  await choose(friend, 3, 'vermilion');
  // Orient the camera only. Attacks use the real input and collision paths.
  await friend.evaluate(() => {
    const { walker: w, titan: t } = lab;
    const dx = t.chest.x - w.feet.x, dz = t.chest.z - w.feet.z;
    w.yaw = Math.atan2(dx, dz);
    w.pitch = Math.atan2(w.feet.y + 1.66 - t.chest.y, Math.hypot(dx, dz));
  });
  await cast(friend);
  await friend.waitForFunction(() => lab.vermilion.left < lab.vermilion.clip && !lab.vermilion.count);
  await check(hp => lab.coop.data.frozen > 0 && lab.bossHud.boss === hp, maxBoss);
  step('Verify deferred damage and shared cooldown');
  await check(hp => lab.coop.data.frozen === 0 && lab.coop.data.cooldown > 0 &&
    lab.bossHud.boss > 0 && lab.bossHud.boss < hp, maxBoss);
  const health = await each(p => p.evaluate(() => lab.bossHud.boss));
  assert.equal(new Set(health).size, 1, 'boss HP must agree ' + health);
  assert.equal(health[0], maxBoss - 6, 'one Normal Vermilion hit, counted once');
  await capture('battle');
  await check(() => !lab.renderer.getContext().isContextLost());
  if (process.argv.includes('--win') || process.argv.includes('--swap')) {
    step('Synthetic finish after real combat, no solo best, host rematch');
    // For the end screen only, fast-forward using the guest hit-report path.
    await friend.evaluate(() => {
      for (let i = 0; i < 8; i++) lab.coop.harm(300, 'sun', lab.titan.chest);
    });
    await check(() => lab.coop.data.phase === 'won' && lab.bossHud.boss === 0 &&
      document.querySelector('#coop-hud .cp-screen:not([hidden]) h1')?.textContent === 'Victory');
    await capture('victory');
    await each(async p => {
      assert(await p.evaluate(() => lab.wonIn < 0 && localStorage.getItem('small-magic.boss.sun.normal') === null),
        'co-op result must not register a solo best');
    });
    await rematch();
  }
  console.log('Boss HP %d → %d', maxBoss, health[0]);
});
