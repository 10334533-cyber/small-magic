// FRIEND_SUITE=clash. Two human-sized targets, facing across open ground.
// Use the real input and replica paths, including the short release stagger.
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

function clearing() {
  const { world } = lab;
  let best, grade = Infinity;
  for (let z = 36; z <= 90; z += 6) for (let mid = -110; mid <= -46; mid += 6) {
    const heights = [];
    for (let x = mid - 24; x <= mid + 24; x += 2) {
      const h = world.ground(x, z);
      if (h <= (world.waterAt?.(x, z) ?? -100)) break;
      heights.push(h);
    }
    if (heights.length !== 25) continue;
    // Keep the view between the two staves clear, not merely the ground.
    let score = Math.max(...heights) - Math.min(...heights);
    for (const tree of world.nearTreesOnSegment(mid - 24, z, mid + 24, z, 4)) {
      if (Math.abs(tree.x - mid) <= 27 && Math.abs(tree.z - z) < 4) score += 4;
    }
    if (score < grade) { grade = score; best = { mid, z }; }
  }
  return best;
}

export async function checkClash({ pages, both, step, shots, synced, initial }) {
  const [host] = pages;
  const wait = (fn, arg) => both(p => p.waitForFunction(fn, arg, { timeout: 45000 }));
  const field = await host.evaluate(clearing);
  assert(field, 'no suitable lane for crossing projectiles');
  for (const key of ['purple', 'zenith']) {
    step(key + ' face each other');
    await both((p, i) => p.evaluate(({ key, i, mid, z }) => {
      const { walker, friends } = lab;
      lab.third = false;
      walker.place(mid + (i ? 24 : -24), z, i ? -Math.PI / 2 : Math.PI / 2);
      walker.pitch = key === 'purple' ? -.02 : -.12;
      lab.vale.resetCamera();
      friends.travel();
      friends.select(key);
    }, { key, i, ...field }));
    await wait(key => lab.spells.cast.key === key && lab.spells.cooldown <= 0 &&
      lab.friends.avatar.remote.feet.distanceTo(lab.walker.feet) > 46, key);
    await sleep(450);
    step(key + ' charge');
    await both(p => p.evaluate(() => lab.spells.press()));
    await wait(key => [lab.spells[key] ?? lab[key], lab.friends.caster[key]].every(s =>
      key === 'purple' ? s.phase === 'pin' : s.phase === 'aloft' && s.radius > 4.1), key);
    await shots(key + '-crossing-held');
    step(key + ' release and collide');
    await both(async (p, i) => {
      if (i) await sleep(55);
      await p.evaluate(() => lab.spells.release());
    });
    await wait(key => lab.friends.clashes.last?.kind === key, key);
    await shots(key + '-contact');
    const [a, b] = await both(p => p.evaluate(() => {
      const { id, kind, p, axis, size } = lab.friends.clashes.last;
      return { id, kind, p, axis, size };
    }));
    assert.deepEqual(a, b, 'both players must see the same impact');
    assert.equal(a.id, 1, 'one collision per pair');
    assert(Math.abs(a.p[0] - field.mid) < 23 && Math.abs(a.p[2] - field.z) < 3, 'impact between the wizards');
    await wait(key => (lab.spells[key] ?? lab[key]).phase === 'after' &&
      lab.friends.caster[key].phase === 'idle', key);
    await sleep(650);
    await shots(key + '-merged-burst');
    await wait(key => (lab.spells[key] ?? lab[key]).phase === 'idle', key);
    const damage = await synced(key + ' shared impact');
    assert.notDeepEqual(damage.ground, initial.ground, 'impact must change terrain');
    assert.deepEqual(await both(p => p.evaluate(() => lab.friends.clashes.count)), [1, 1]);
    assert(await host.evaluate(() => lab.friends.reset()));
    await synced(key + ' reset', initial);
    await wait(() => lab.friends.clashes.count === 0);
  }
}
