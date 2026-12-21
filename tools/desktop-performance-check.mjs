// node tools/desktop-performance-check.mjs [dist] [saved|url|standard]
// Use a fresh desktop profile per launch. Exercise the real renderer and controls
// without capturing the user's pointer or connecting to a multiplayer server.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { localServer } from './serve.mjs';

const routes = {
  Bellwater: '?sandbox',
  Meadow: '?sandbox&map=meadow',
  Hyperion: '?sandbox&boss',
  Erebus: '?sandbox&boss=night',
};
const cases = {
  saved: Object.keys(routes).map(scene => [scene, 'performance']),
  url: Object.keys(routes).map(scene => [scene, 'medium', 'performance']),
  standard: [
    ['Bellwater', 'auto'], ['Meadow', 'low'], ['Hyperion', 'medium'], ['Erebus', 'high'],
    ['Bellwater', 'performance', 'low'],
  ],
};
const [folder = 'dist', group] = process.argv.slice(2);
assert(!group || Object.hasOwn(cases, group), 'Use saved, url or standard');
const viewport = { width: 1600, height: 900 };

function inspect() {
  const { grade, post, renderer, scene, vale, bossHud, titanFight, nightFight } = lab;
  const gl = renderer.getContext();
  // Three includes shader defines and the terrain's custom key in each linked program key.
  const hasProgram = (...parts) => renderer.info.programs.some(p => parts.every(k => p.cacheKey.includes(k)));
  let tiles = 0;
  scene.traverse(mesh => {
    if (mesh.geometry?.attributes?.aTile && mesh.geometry.instanceCount > 0) tiles++;
  });
  return {
    scene: vale ? 'Bellwater' : titanFight ? 'Hyperion' : nightFight ? 'Erebus' : 'Meadow',
    boss: !!bossHud,
    saved: JSON.parse(localStorage.getItem('small-magic.settings')).quality,
    name: grade.name, auto: grade.auto, fixed: grade.fixed, probes: lab.probes.length,
    performanceMode: post.performanceMode, samples: post.samples, sunSteps: post.sunSteps,
    level: window.__mobileTest.snapshot().level,
    buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    tiles, compact: hasProgram('land-true', '-compact'),
    quiet: hasProgram('PERFORMANCE_PAGE', 'QUIET_PAGE'), fight: hasProgram('FIGHT_PAGE'),
    glError: gl.getError(), lost: gl.isContextLost(),
  };
}

async function checkControls(page) {
  await page.mouse.click(720, 400);
  await page.waitForFunction(() => window.__mobileTest.snapshot().begun &&
    document.pointerLockElement === lab.renderer.domElement);
  const start = await page.evaluate(() => window.__mobileTest.snapshot());
  await page.keyboard.down('w');
  await page.mouse.move(820, 400, { steps: 4 });
  await page.waitForFunction(({ x, z, yaw }) => {
    const w = lab.walker;
    return Math.hypot(w.feet.x - x, w.feet.z - z) > .1 && Math.abs(w.yaw - yaw) > .02;
  }, start);
  await page.keyboard.up('w');
  assert.equal(await page.evaluate(() => window.__mobileTest.snapshot().device), 'keys');
  assert.equal(await page.locator('html.mobile-device,html.touch-mode,#touch-play,#touch-cast,.tm-hud').count(), 0);
  assert.equal(await page.evaluate(() => !!lab.input.touch), false);
}

async function check(browser, base, scene, saved, override) {
  const expected = override ?? saved;
  const perf = expected === 'performance';
  const boss = scene === 'Hyperion' || scene === 'Erebus';
  const url = base + '/' + routes[scene] + (override ? '&q=' + override : '') + '&nopad&mobtest';
  const page = await browser.newPage({ viewport, serviceWorkers: 'block' });
  const errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) errors.push(m.text().slice(0, 400));
  });
  // Playwright's action timeouts don't cover evaluate() on a stalled renderer.
  const deadline = setTimeout(() => {
    console.error('Desktop check exceeded three minutes', url);
    void browser.close();
  }, 180000);
  try {
    await page.route('**/*', r => new URL(r.request().url()).origin === base ? r.continue() : r.abort());
    await page.routeWebSocket('**/*', socket => socket.close());
    await page.addInitScript(quality => {
      localStorage.setItem('small-magic.settings', JSON.stringify({ quality }));
    }, saved);
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
    assert(response.ok(), 'Missing game build at ' + folder);
    const ready = await page.waitForFunction(() => window.lab?.ready ||
      document.querySelector('#loading.failed')?.textContent, null, { timeout: 120000 });
    assert.equal(await ready.jsonValue(), true, 'Game failed to start');

    // Read the initial budget under the cover, before live frame times can change it.
    const s = await page.evaluate(inspect);
    assert.equal(s.scene, scene);
    assert.equal(s.boss, boss);
    assert.equal(s.saved, saved, 'URL overrode the stored preference');
    assert.equal(s.auto, expected === 'auto');
    assert.equal(s.fixed, perf || !!override);
    if (s.auto) assert(['high', 'medium', 'low'].includes(s.name));
    else {
      assert.equal(s.name, expected);
      assert.equal(s.probes, 0, 'Manual quality ran Auto probes');
    }
    assert.equal(s.performanceMode, perf);
    assert.equal(s.quiet, perf, 'Lightweight lighting program');
    assert.equal(s.fight, perf && boss, 'Boss lighting program');
    assert.equal(s.compact, perf, 'Compact terrain shader');
    assert.equal(s.tiles > 0, perf || scene === 'Bellwater', 'Visible tiled terrain');
    assert.equal(s.level, perf ? 2 : undefined, 'Adaptive resolution');
    assert.equal(s.samples, { performance: 0, low: 2, medium: 4, high: 4 }[s.name]);
    assert.equal(s.sunSteps === 4, perf);
    assert.deepEqual(s.buffer, perf ? [1280, 720] : s.name === 'low' ? [1200, 675] : [1600, 900]);
    assert.equal(s.lost, false);
    assert.equal(s.glError, 0);
    await checkControls(page);
    assert.equal(await page.evaluate(() => lab.renderer.getContext().getError()), 0);
    assert.deepEqual(errors, []);
    console.log('PASS', scene, 'saved', saved, 'q', override ?? '-', s.name, s.buffer.join('x'));
  } catch (error) {
    console.error(scene, saved, url, errors.slice(0, 3));
    throw error;
  } finally {
    clearTimeout(deadline);
    await page.close();
  }
}

guard(chromium);
const server = localServer(folder);
let browser;
try {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-background-networking'] });
  for (const row of group ? cases[group] : Object.values(cases).flat()) await check(browser, base, ...row);
} finally {
  server.close();
  server.closeAllConnections();
  await browser?.close();
}
