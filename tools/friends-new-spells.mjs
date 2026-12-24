// Imported by friends-check.mjs after both seats have entered Bellbridge.
// Use the ordinary press/aim/release path on one client. Never invoke the
// replica's event handlers or assign HP, projectile positions or damage.
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual as equal } from 'node:util';

// The dragon head, flying stars and plant impact can live for only a few
// frames. Record them in the page while the other page is taking a still.
function observe({ effect, owner, local }) {
  const s = local ? lab.spells[effect] ?? lab[effect] : lab.friends.caster[effect];
  if (!s) throw Error((local ? 'Missing local ' : 'Missing remote ') + effect);
  const target = lab.friends.spar.health[1 - owner];
  const probe = window.castProbe = {
    phases: [], startHP: target.hp, lowHP: target.hp, written: 0, flying: 0, dragon: false,
    started: lab.air.uniforms.uNow.value, age: 0,
  };
  function read() {
    if (window.castProbe !== probe) return;
    probe.age = lab.air.uniforms.uNow.value - probe.started;
    if (probe.phases.at(-1) !== s.phase) probe.phases.push(s.phase);
    probe.lowHP = Math.min(probe.lowHP, lab.friends.spar.health[1 - owner].hp);
    if (effect === 'constellation') {
      probe.written = Math.max(probe.written, s.written);
      probe.flying = Math.max(probe.flying, s.flying);
    }
    if (effect === 'earth' && !probe.dragon) probe.dragon = s.pillars.some(p => p.dragon);
    requestAnimationFrame(read);
  }
  read();
}

function aimAtFriend(height) {
  const { walker, friends } = lab;
  lab.third = false;
  const d = friends.avatar.remote.feet.clone().sub(walker.feet);
  walker.yaw = Math.atan2(d.x, d.z);
  walker.pitch = Math.atan2(1.66 - height - d.y, Math.hypot(d.x, d.z));
}

export async function checkNewSpells(suite, { pages, both, step, shots, synced, initial }) {
  const [host] = pages;
  const seats = await both(p => p.evaluate(() => lab.walker.feet.toArray()));
  const wait = (fn, arg) => both(p => p.waitForFunction(fn, arg));
  const seen = phase => wait(phase => window.castProbe.phases.includes(phase), phase);
  const elapsed = seconds => wait(t => window.castProbe.age >= t, seconds);
  const read = () => both(p => p.evaluate(() => window.castProbe));
  const reset = async () => {
    assert(await host.evaluate(() => lab.friends.reset()));
    await synced('restore Bellbridge', initial);
    await wait(() => lab.friends.spar.on && lab.friends.spar.health.every(s => s.hp === 150 && !s.down));
    // R restores the map in place. Put both testers back on their original
    // grass patches so knockback, flight or a crater cannot spoil the next aim.
    await both((p, i) => p.evaluate(([x, y, z]) => {
      const { walker, vale } = lab;
      walker.place(x, z, walker.yaw);
      walker.feet.y = y;
      vale.resetCamera();
    }, seats[i]));
    await both((p, i) => p.waitForFunction(([x, y, z]) => {
      const v = lab.friends.avatar.remote.feet;
      return Math.hypot(v.x - x, v.y - y, v.z - z) < .45;
    }, seats[1 - i]));
  };
  async function test(key, owner, height, cast, { great = false, damage = false } = {}) {
    const effect = ({ singularity: 'hole', tornado: 'twister' })[key] ?? key;
    const page = pages[owner];
    const label = (great ? 'great ' : '') + key;
    step((owner ? 'guest ' : 'host ') + label);
    await page.evaluate(k => lab.friends.select(k), key);
    await page.waitForFunction(k => lab.spells.cast.key === k && lab.spells.cooldown <= 0, key);
    await both((p, i) => p.evaluate(aimAtFriend, i === owner ? height : 1));
    await sleep(240);
    await both((p, i) => p.evaluate(observe, { effect, owner, local: i === owner }));
    try {
      if (great) {
        await page.keyboard.down('e');
        try { await cast(page); }
        finally { await page.keyboard.up('e'); }
      } else {
        await page.evaluate(() => lab.spells.press());
        await cast(page, () => page.evaluate(() => lab.spells.release()));
      }
      await wait(() => window.castProbe.lowHP < window.castProbe.startHP);
      const after = await synced(label + ' world');
      if (damage) assert(!equal(after, initial), label + ' did not disturb Bellwater');
      // A second impact can arrive after the first HP update. Compare
      // the lowest value seen on each client after the world settles.
      const end = Date.now() + 2500;
      let stats = await read();
      while (stats[0].lowHP !== stats[1].lowHP && Date.now() < end) {
        await sleep(100);
        stats = await read();
      }
      assert.equal(stats[0].lowHP, stats[1].lowHP, label + ' HP mismatch');
      console.log(label, stats.map(s => s.phases.join('/')).join(' | '), 'target HP', stats[0].lowHP);
    } catch (err) {
      console.error('Controller traces', await read());
      throw err;
    } finally {
      await both(p => p.evaluate(() => { delete window.castProbe; }));
    }
    await reset();
  }

  await host.keyboard.press('g');
  await wait(() => lab.friends.spar.on);
  if (suite === 'sky') {
    await test('smite', 1, 1, async (p, release) => {
      await seen('charge');
      await elapsed(1.2);
      // Re-aim at the other wizard after the caster has risen to throw.
      await p.evaluate(aimAtFriend, 1);
      await sleep(300);
      await release();
      await seen('planted');
      await shots('spear');
      await seen('after');
    });
    await test('gaze', 0, 0, async (_, release) => {
      await seen('open');
      await elapsed(1.4);
      await shots('gaze');
      await release();
      await seen('shut');
    });
  } else if (suite === 'stars') {
    await test('constellation', 1, 1, async (p, release) => {
      await p.waitForFunction(() => window.castProbe.written >= 1);
      for (let n = 2; n <= 4; n++) {
        await p.evaluate(() => lab.constellation.steer(.22, 0));
        await p.waitForFunction(n => window.castProbe.written >= n, n);
      }
      await wait(() => window.castProbe.written >= 4);
      await shots('stars');
      await release();
      await wait(() => window.castProbe.flying > 0);
      await seen('fire');
    });
    await test('constellation', 1, 1, async () => {
      await seen('great');
      await shots('great');
    }, { great: true });
    await test('earth', 1, 0, async (p, release) => {
      await p.evaluate(() => { lab.walker.pitch = .65; });
      await seen('draw');
      await p.waitForFunction(() => lab.earth.charge > 0);
      await p.evaluate(aimAtFriend, 1.1);
      await sleep(260);
      await release();
      await wait(() => window.castProbe.dragon);
      await shots('dragons');
    });
  } else if (suite === 'gravity') {
    await test('singularity', 1, 0, async (_, release) => {
      await seen('open');
      await elapsed(2.2);
      await shots('singularity');
      await release();
      await seen('burst');
      await sleep(850);
    });
    await test('tornado', 0, 0, async (_, release) => {
      await seen('live');
      await elapsed(3.5);
      await shots('tornado');
      await release();
      await seen('lift');
    });
    // Gather always forms between the wizard and the sun. Have the host
    // stand just off the beam so this checks the field as well as the crater.
    const landing = await pages[1].evaluate(() => {
      const { x, z } = lab.walker.feet.clone().addScaledVector(lab.air.uniforms.uSun.value, 54);
      return [x + 5, z];
    });
    await host.evaluate(([x, z]) => {
      lab.walker.place(x, z, lab.walker.yaw);
      lab.vale.resetCamera();
    }, landing);
    await pages[1].waitForFunction(([x, z]) => {
      const f = lab.friends.avatar.remote.feet;
      return Math.hypot(f.x - x, f.z - z) < 1;
    }, landing);
    await test('gather', 1, 0, async (p, release) => {
      await p.evaluate(() => {
        const sun = lab.air.uniforms.uSun.value;
        lab.walker.yaw = Math.atan2(sun.x, sun.z);
        lab.walker.pitch = -Math.asin(sun.y);
      });
      await seen('gather');
      await elapsed(5.8);
      await shots('gather');
      await release();
      await seen('after');
      await sleep(1500);
    }, { damage: true });
  }
  await host.keyboard.press('g');
  await wait(() => !lab.friends.spar.on);
}
