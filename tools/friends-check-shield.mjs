import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

export async function checkShield({ pages, both, step, shots, synced, initial }) {
  const [host, guest] = pages;
  const wait = fn => both(page => page.waitForFunction(fn, undefined, { timeout: 18000 }));
  async function face() {
    await both(page => page.evaluate(() => {
      lab.third = false;
      const { walker, friends } = lab;
      const relative = friends.avatar.remote.feet.clone().sub(walker.feet);
      walker.yaw = Math.atan2(relative.x, relative.z);
      walker.pitch = Math.atan2(.59 - relative.y, Math.hypot(relative.x, relative.z));
    }));
    await sleep(350);
  }

  step('dedicated shield beside nine spells');
  await wait(() => document.querySelector('#spells .friend-shield img')?.naturalWidth > 0);
  await both(page => page.evaluate(() => lab.friends.select('earth')));
  await wait(() => lab.spells.cast.key === 'earth');
  for (const page of pages) {
    const slots = await page.evaluate(() => [...document.querySelectorAll('#spells .row .spell i')].map(k => k.getAttribute('aria-label') ?? k.textContent));
    assert.deepEqual(slots, ['1','2','3','4','5','6','7','8','9','Right click']);
    assert(await page.locator('#spells .friend-shield i svg').isVisible());
  }
  await shots('off');
  await host.keyboard.press('g');
  await wait(() => lab.friends.spar.on);
  await face();
  step('guard, store and return on guest release');
  await guest.mouse.move(512, 288);
  await guest.mouse.down({ button: 'right' });
  await wait(() => lab.friends.spar.health[1].guard);
  await sleep(950);
  await shots('raised');
  await host.evaluate(() => lab.friends.select('chains'));
  await host.waitForFunction(() => lab.spells.cast.key === 'chains' && !lab.spells.cooldown);
  await host.evaluate(() => lab.spells.press());
  await wait(() => lab.friends.spar.health[1].stored > 0);
  await host.evaluate(() => lab.spells.release());
  await wait(() => {
    const s = lab.friends.spar.health[1];
    return !s.bound && s.ward === 72 && s.hp === 150;
  });
  await shots('charged');
  await guest.mouse.up({ button: 'right' });
  await wait(() => lab.friends.spar.health[0].hp < 150);
  await host.evaluate(() => lab.friends.reset());
  await wait(() => lab.friends.spar.health.every(s => s.hp === 150 && s.ward === 84 && !s.guard));

  step('Purple through all seven layers');
  await face();
  await guest.evaluate(() => lab.friends.select('purple'));
  await guest.waitForFunction(() => lab.spells.cast.key === 'purple' && !lab.spells.cooldown);
  await host.keyboard.down('f');
  await wait(() => lab.friends.spar.health[0].guard);
  await guest.evaluate(() => lab.spells.press());
  await host.waitForFunction(() => lab.friends.caster.purple.phase === 'pin');
  await guest.waitForFunction(() => lab.purple.phase === 'pin');
  await shots('purple');
  await guest.evaluate(() => lab.spells.release());
  await wait(() => {
    const s = lab.friends.spar.health[0];
    return !s.guard && s.hp === 40 && s.ward === 0;
  });
  await host.keyboard.up('f');
  await shots('shattered');
  await wait(() => lab.friends.spar.health[0].ward >= 12);
  await synced('shield world');
  await host.evaluate(() => lab.friends.reset());
  await synced('post shield reset', initial);
}
