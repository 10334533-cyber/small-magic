import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import assert from 'node:assert/strict';
guard(chromium);
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-300));
  });
  await p.goto('http://127.0.0.1:5608/?sandbox&hand=rift&capture&nopad&nosound');
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 80000 });
  const result = await p.evaluate(() => {
    const { scene, world } = lab;
    let geo;
    scene.traverse((m) => {
      const a = m.geometry?.attributes;
      if (a?.kind && a?.part && a?.tree && a?.tint) geo = m.geometry;
    });
    const { kind, position } = geo.attributes;
    const beds = [
      [-0.9, 6.3],
      [-0.4, 5.2],
      [0.1, 4.2],
      [0.5, 3.2],
      [0.9, 2.3],
      [-3.5, 20],
      [4.5, 2.2],
      [-5.5, 6.5],
    ];
    // Adjacent stepping stones overlap. Identify complete stones by their
    // material seed and centroid so the far lip belongs to the correct bed.
    const props = new Map();
    for (let i = 0; i < kind.count; i++) {
      if (kind.getX(i) !== 1) continue;
      const seed = kind.getZ(i);
      if (!props.has(seed)) props.set(seed, { x: 0, z: 0, verts: [] });
      const rock = props.get(seed);
      rock.x += position.getX(i);
      rock.z += position.getZ(i);
      rock.verts.push([i, position.getY(i)]);
    }
    const groups = beds.map(
      ([x, z]) =>
        [...props.values()].find((r) => Math.hypot(r.x / r.verts.length - x, r.z / r.verts.length - z) < 0.25)?.verts ??
        [],
    );
    const initial = world.bared;
    const plan = world.planFault({ x: 0, z: 36 }, { x: 0, z: -1 });
    world.fault(plan);
    const cuts = beds.map(([x, z]) => world.dugAt(x, z));
    const maxError = () =>
      Math.max(
        ...groups.map((list, j) =>
          Math.max(...list.map(([i, y]) => Math.abs(position.getY(i) - y - world.dugAt(...beds[j])))),
        ),
      );
    const error = maxError();
    world.unbare(initial);
    return { counts: groups.map((g) => g.length), cuts, error, reset: maxError() };
  });
  console.log(result);
  assert(
    result.counts.every((n) => n > 0) &&
      result.cuts.every((c) => c < -5) &&
      result.error < 0.00001 &&
      result.reset === 0,
  );
  assert.deepEqual(errors, []);
  console.log('PASS');
} finally {
  await browser.close();
}
