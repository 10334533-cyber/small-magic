// node tools/mobile-preview/check.mjs
// Temporary loopback server with a dummy session. No game assets or LAN access.
import { strict as assert } from 'node:assert';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { chromium } from 'playwright-core';
import { serveMobileLauncher } from '../mobile-preview.mjs';
import { installMobileApp } from '../../src/mobile-install.js';

const server = createServer((req, res) => {
  const allowed = req.headers.cookie === 'test=ok';
  if (serveMobileLauncher(req, res, allowed)) return;
  if (!allowed) return res.writeHead(403).end();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(`<!doctype html><title>Test</title><script>
    window.__phonePreview = !location.search.includes("nomarker");
    const install = ${installMobileApp};
    window.result = install();
    window.repeat = install();
  </script><body>Ready</body>`);
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
let context;
try {
  const response = await fetch(origin + '/mobile.webmanifest');
  assert.equal(response.headers.get('content-type'), 'application/manifest+json');
  const manifest = await response.json();
  assert.equal(manifest.start_url, '/?sandbox&touch=1&q=performance&app=1');
  const link = origin + manifest.start_url;
  const expired = await fetch(link);
  assert.equal(expired.status, 403);
  assert.equal(expired.headers.get('cache-control'), 'no-store');
  assert.match(await expired.text(), /playtest QR code/);
  for (const path of ['/', '/mobile/icon-200.png', '/mobile/icons.mjs', '/people/wizard.glb']) {
    assert.equal((await fetch(origin + path)).status, 403);
  }
  assert.equal((await fetch(origin + '/mobile.webmanifest', { method: 'POST' })).status, 403);
  const icons = [...manifest.icons, { src: '/mobile/apple-touch-icon.png', sizes: '180x180' }];
  for (const icon of icons) {
    const r = await fetch(origin + icon.src);
    assert.equal(r.headers.get('content-type'), 'image/png');
    const image = Buffer.from(await r.arrayBuffer());
    assert.equal(image.readUInt32BE(16) + 'x' + image.readUInt32BE(20), icon.sizes);
  }

  // An empty name creates a disposable profile. Chrome disables installation
  // in incognito contexts, including the default Playwright browser context.
  context = await chromium.launchPersistentContext('', {
    channel: 'chrome', headless: true, args: ['--disable-background-networking'],
    isMobile: true, hasTouch: true, viewport: { width: 932, height: 347 },
  });
  await context.addCookies([{ name: 'test', value: 'ok', url: origin }]);
  const page = await context.newPage();
  for (const path of ['/', '/?app=1', '/?sandbox&touch=1', manifest.start_url + '&nomarker', '/other' + manifest.start_url]) {
    await page.goto(origin + path);
    assert.equal(await page.evaluate(() => window.result), false);
    assert.equal(await page.locator('link[rel=manifest]').count(), 0);
  }
  await page.goto(link);
  assert.deepEqual(await page.evaluate(() => [window.result, window.repeat]), [true, false]);
  const session = await context.newCDPSession(page);
  const meta = await session.send('Page.getAppManifest');
  assert.deepEqual(meta.errors, []);
  assert.equal(meta.url, origin + '/mobile.webmanifest');
  assert.deepEqual((await session.send('Page.getInstallabilityErrors')).installabilityErrors, []);
  assert.equal(await page.locator('link[rel=manifest]').count(), 1);
  assert.equal(await page.locator('link[rel=apple-touch-icon]').count(), 1);
  assert.equal(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length), 0);
  const installedInFrame = await page.evaluate(async src => {
    const el = document.createElement('iframe');
    el.src = src;
    const loaded = new Promise(resolve => { el.onload = resolve; });
    document.body.appendChild(el);
    await loaded;
    return el.contentWindow.result;
  }, link);
  assert.equal(installedInFrame, false);
  console.log('Mobile launcher, icon, scope and Chrome installability checks passed.');
} finally {
  await context?.close();
  server.close();
  server.closeAllConnections();
}
