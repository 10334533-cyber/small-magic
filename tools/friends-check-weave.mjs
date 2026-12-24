// Run with FRIEND_SUITE=weave. FRIEND_WEAVE_ONLY can isolate one encounter.
// These are live casts in a paired room. Only the starting positions, camera
// and cursor are scripted. No packets or collision results are injected.
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

export async function checkWeave({ pages, both, step, shots, synced, initial }) {
  const [host, guest] = pages;
  const press = p => p.evaluate(() => lab.spells.press());
  const release = p => p.evaluate(() => lab.spells.release());
  const wait = (fn, arg) => both(p => p.waitForFunction(fn, arg, { timeout: 12000 }));

  // An open lane at z=25. Look along +x. For ground spells target the grass
  // 22 m ahead, leaving the guest in range of the funnel with Frost.
  async function lineUp(spell, guestX, pitch) {
    await both((page, i) => page.evaluate(([key, x, tilt]) => {
      lab.third = false;
      const w = lab.walker;
      w.place(x, 25, x === -113 ? Math.PI / 2 : -Math.PI / 2);
      w.pitch = tilt ?? Math.atan2(w.feet.y + 1.66 - lab.ground(-91, 25), 22);
      lab.friends.select(key);
    }, i ? ['fire', guestX, 0] : [spell, -113, pitch]));
    await wait(([key, x]) => {
      const { friends, spells, walker } = lab;
      return !friends.spar.on && walker.grounded && spells.cooldown <= 0 &&
        spells.cast.key === (friends.host ? key : 'fire') &&
        Math.abs(friends.avatar.remote.feet.x - (friends.host ? x : -113)) < .25;
    }, [spell, guestX]);
    await sleep(220);
  }

  async function aim(field, lift, key = 'fire') {
    if (key !== 'fire') {
      await guest.evaluate(k => lab.friends.select(k), key);
      await guest.waitForFunction(k => lab.spells.cast.key === k && lab.spells.cooldown <= 0, key);
    }
    await guest.evaluate(([name, y]) => {
      const spell = lab.friends.caster[name];
      const d = (spell.centre ?? spell.base).clone().sub(lab.camera.position);
      lab.walker.yaw = Math.atan2(d.x, d.z);
      lab.walker.pitch = Math.atan2(-d.y - y, Math.hypot(d.x, d.z));
    }, [field, lift]);
    await sleep(200);
  }

  async function fire() {
    await press(guest);
    await wait(() => {
      const { cast } = (lab.friends.host ? lab.friends.caster : lab).spells;
      return cast.key === 'fire' && cast.holding && cast.charge >= .07;
    });
    await release(guest);
  }

  async function consumed(kind) {
    await wait(k => lab.friends.weave.counts[k] === 1, kind);
    // Read the actual projectiles as well as the synchronized event count.
    const bolts = await both(p => p.evaluate(() =>
      (lab.friends.host ? lab.friends.caster : lab).spells.bolts.length));
    assert.deepEqual(bolts, [0, 0], kind + ' left a Fire bolt in flight');
    if (kind !== 'cleave') {
      assert(await host.evaluate(() => lab.friends.weave.counts.bent > 0), kind + ' did not bend Fire');
    }
  }

  async function fusion() {
    step('Blue bends and absorbs Fire');
    await lineUp('lodestar', -90, -.36);
    await press(host);
    await wait(() => {
      const b = (lab.friends.host ? lab : lab.friends.caster).lodestar;
      return b.phase === 'out' && b.speed < 2 && b.centre.x > -82;
    });
    await aim('lodestar', -.9);
    await fire();
    await consumed('blue');

    step('guest Red meets host Blue');
    await aim('lodestar', 0, 'red');
    await press(guest);
    await wait(() => (lab.friends.host ? lab.friends.caster : lab).red.phase === 'pin');
    await release(guest);
    await wait(() => {
      const { friends } = lab;
      const red = friends.host ? friends.caster : lab;
      const blue = friends.host ? lab : friends.caster;
      return friends.fusion.count === 1 && red.red.phase === 'idle' &&
        red.purple.phase === 'flight' && blue.lodestar.phase === 'idle';
    });
    await release(host);
    const [a, b] = await both(page => page.evaluate(() => {
      const { seq, by, p, d } = lab.friends.fusion.last;
      return { seq, by, p, d };
    }));
    assert.equal(a.by, 1, 'Purple should belong to the Red caster');
    assert.deepEqual(a, b, 'Peers disagree on Purple origin or direction');
    await shots('weave-fusion');
  }

  async function hole() {
    step('Singularity bends and swallows Fire');
    await lineUp('singularity', -73);
    await press(host);
    await wait(() => {
      const h = (lab.friends.host ? lab : lab.friends.caster).hole;
      return h.phase === 'open' && h.grip > .3;
    });
    await aim('hole', -.9);
    await fire();
    await consumed('hole');
    await shots('weave-hole');
    await release(host);
  }

  async function firewind() {
    step('Fire lights the other wizard’s Tornado');
    await lineUp('tornado', -81);
    await press(host);
    await wait(() => (lab.friends.host ? lab : lab.friends.caster).twister.phase === 'live');
    await aim('twister', 1.5);
    await fire();
    await wait(() => lab.friends.firewind.count === 1 &&
      (lab.friends.host ? lab : lab.friends.caster).twister.fire > .55);
    await shots('weave-firewind');
    step('Frost quenches the burning Tornado');
    await aim('twister', 0, 'frost');
    await press(guest);
    await wait(() => {
      const t = (lab.friends.host ? lab : lab.friends.caster).twister;
      return lab.friends.firewind.doused === 1 && t.phase === 'live' && t.fire < .2;
    });
    await release(guest);
    await release(host);
  }

  async function cleave() {
    step('Cleave intercepts a live Fire bolt');
    await lineUp('cleave', -73, 0);
    await press(host);
    await host.waitForFunction(() => lab.spells.cleave.phase === 'aim');
    await release(host);
    // Let the game sample the release between opening the brush and drawing.
    await host.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    // Draw vertically through the bolt's path. Wait for the host to see
    // the incoming shot before tapping to execute the stored cut.
    await host.evaluate(() => lab.spells.cleave.place(0, -.78));
    await press(host);
    await host.waitForFunction(() => lab.spells.cleave.phase === 'draw');
    await host.evaluate(() => lab.spells.cleave.place(0, .78));
    await host.waitForFunction(() => lab.spells.cleave.charge > .4);
    await release(host);
    await host.waitForFunction(() => lab.spells.cleave.laid === 1);
    await fire();
    await host.waitForFunction(() => lab.friends.caster.spells.bolts.length > 0);
    await press(host);
    await host.waitForFunction(() => lab.spells.cleave.phase === 'draw');
    await release(host);
    await consumed('cleave');
    await shots('weave-cleave');
  }

  const cases = { fusion, hole, firewind, cleave };
  const only = process.env.FRIEND_WEAVE_ONLY;
  assert(!only || Object.hasOwn(cases, only), 'Unknown FRIEND_WEAVE_ONLY case');
  for (const [name, encounter] of Object.entries(cases)) {
    if (only && only !== name) continue;
    try {
      await encounter();
      await synced(name);
      await host.evaluate(() => lab.friends.reset());
      await synced(name + ' reset', initial);
    } catch (error) {
      console.error(name, await both(p => p.evaluate(() => {
        const f = lab.friends;
        const state = k => ({
          spell: k.spells.cast.key, bolts: k.spells.bolts.length, blue: k.lodestar.phase,
          red: k.red.phase, purple: k.purple.phase, hole: k.hole.phase,
          tornado: k.twister.phase, heat: k.twister.fire, cleave: k.spells.cleave.phase,
        });
        return { local: state(lab), remote: state(f.caster), weave: f.weave.counts,
          fusion: f.fusion.count, lit: f.firewind.count, doused: f.firewind.doused };
      }).catch(() => null)));
      throw error;
    }
  }
}
