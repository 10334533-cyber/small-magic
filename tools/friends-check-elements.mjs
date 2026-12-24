import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

export async function checkElements({ pages, both, step, shots, synced, initial }) {
  const [host, guest] = pages;
  const wait = fn => both(p => p.waitForFunction(fn, undefined, { timeout: 14000 }));
  async function select(key) {
    await both(p => p.evaluate(() => {
      const { walker, friends } = lab;
      lab.third = false;
      const d = friends.avatar.remote.feet.clone().sub(walker.feet);
      walker.yaw = Math.atan2(d.x, d.z);
      walker.pitch = Math.atan2(.57 - d.y, Math.hypot(d.x, d.z));
    }));
    await guest.evaluate(key => lab.friends.select(key), key);
    await guest.waitForFunction(key => lab.spells.cast.key === key && !lab.spells.cooldown, key);
    await sleep(320);
  }
  const press = () => guest.evaluate(() => lab.spells.press());
  const release = () => guest.evaluate(() => lab.spells.release());
  await host.keyboard.press('g');
  await wait(() => lab.friends.spar.on);
  step('Great Shield blocks the chill of Frost');
  await select('frost');
  await host.keyboard.down('f');
  await wait(() => lab.friends.spar.health[0].guard);
  await press();
  await wait(() => lab.friends.spar.health[0].ward < 84);
  await release();
  await wait(() => !lab.friends.spar.health[0].chill && lab.friends.spar.health[0].hp === 150);
  await host.keyboard.up('f');
  await host.evaluate(() => lab.friends.reset());
  await wait(() => lab.friends.spar.health.every(s => s.hp === 150 && !s.guard && !s.recovery && s.ward === 84));
  step('unblocked Frost slows the host');
  await select('frost');
  await press();
  await wait(() => lab.friends.spar.health[0].hp <= 129 && lab.friends.spar.health[0].chill > 0);
  assert.equal(await host.evaluate(() => lab.friends.slow), .75);
  await release();
  step('Growth restores the other wizard');
  await select('growth');
  await press();
  await wait(() => lab.friends.spar.health[0].hp > 129 && lab.friends.spar.health[0].chill === 0);
  await shots('growth');
  await wait(() => lab.friends.spar.health[0].hp === 150);
  await release();
  assert.equal(await host.evaluate(() => lab.friends.slow), 1);
  step('Wind pushes the host away');
  await select('wind');
  const from = await host.evaluate(() => lab.walker.feet.toArray());
  await press();
  await guest.waitForFunction(() => lab.spells.cast.charge > .25);
  await release();
  await wait(() => lab.friends.spar.health[0].hp === 138);
  await host.waitForFunction(p => lab.walker.feet.distanceTo(lab.walker.feet.clone().fromArray(p)) > 1, from);
  await synced('elements');
  await host.evaluate(() => lab.friends.reset());
  await synced('elements reset', initial);
}
