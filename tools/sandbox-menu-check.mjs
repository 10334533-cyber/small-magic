// Real menu, sandbox travel and controller controls. Only the pad and pointer
// lock are simulated. Patch events are collected locally. Run against a local built game with node tools/sandbox-menu-check.mjs.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
guard(chromium);
const port = Number(process.argv[2] ?? '5567');
assert(Number.isInteger(port) && port > 1023 && port < 65536);
const base = 'http://127.0.0.1:' + port + '/';
const browser = await chromium.launch({channel:'chrome', headless:true, args:['--mute-audio']});
try {
  const p = await browser.newPage({viewport:{width:1280,height:720}, serviceWorkers:'block'});
  const errors = [], events = [];
  const calls = name => events.filter(e => e.name === name).map(e => e.props);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => {
    if (m.text().startsWith('local-track ')) events.push(JSON.parse(m.text().slice(12)));
    if (/GL_INVALID|Shader Error/.test(m.text())) errors.push(m.text().slice(0,200));
  });
  p.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url()); });
  await p.route('**/*', r => /^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(base) ? r.continue() : r.abort());
  await p.routeWebSocket('**/*', ws => ws.close());
  await p.addInitScript(() => {
    window.patch = {track(name, props) { console.log('local-track '+JSON.stringify({name,props})); }};
    localStorage.setItem('small-magic.grade','low');
    const pad = window.testPad = {
      id:'Xbox Controller', index:0, connected:true, mapping:'standard', axes:[0,0,0,0],
      buttons:Array.from({ length:18 }, () => ({pressed:false, value:0})),
    };
    Object.defineProperty(navigator, 'getGamepads', {value:() => [pad]});
  });
  const press = key => p.keyboard.press(key);
  const pad = index => p.evaluate(async i => {
    for (const pressed of [true,false]) {
      Object.assign(testPad.buttons[i], {pressed, value:Number(pressed)});
      for (let j=0;j<4;j++) await new Promise(requestAnimationFrame);
    }
  }, index);
  const ready = () => p.waitForFunction(() => window.lab?.ready, null, {timeout:90000});
  const menu = () => p.evaluate(() => lab.menu.page);
  const start = async () => {
    await ready();
    await p.mouse.click(634,350);
    await p.waitForFunction(() => document.pointerLockElement);
    await p.waitForTimeout(700);
  };
  await p.goto(base);
  await ready();
  await p.waitForSelector('.title-vista.ready');
  const buttons = p.locator('#lobby .list button:visible');
  assert.deepEqual(await buttons.evaluateAll(bs => bs.slice(0,4).map(b => b.dataset.do)), ['sandbox','duels','bosses','handmode']);
  assert.equal(await buttons.first().locator('em').textContent(), 'New map');
  await buttons.first().click();
  await p.waitForURL(u => u.searchParams.has('sandbox'));
  await start();
  assert.equal(await p.evaluate(() => lab.vale.site), 'bellbridge');
  const tips = await p.evaluate(() => ['map','reset','book'].map(id => document.querySelector('#'+id+'-tip').getBoundingClientRect().top));
  assert(tips[0] < tips[1] && tips[1] < tips[2]);
  await pad(2);
  assert.equal(await menu(), 'travel');
  assert.equal(await p.locator('#map-tip .k').textContent(), 'X');
  await pad(13);
  assert.equal(await p.locator('.st-active').getAttribute('data-stop'), 'inn');
  await pad(0);
  assert.equal(await p.evaluate(() => lab.vale.site), 'inn');
  await p.evaluate(() => { testPad.id='DualSense Wireless Controller'; });
  await pad(2);
  assert.equal(await menu(), 'travel');
  assert.equal(await p.locator('#map-tip svg').count(), 1);
  await pad(1);
  assert.equal(await menu(), null);
  await pad(8);
  assert(await p.evaluate(() => lab.book.shown));
  await pad(2);
  assert.equal(await menu(), null, 'Square belongs to the spellbook while it is open');
  await pad(1);
  await p.evaluate(() => lab.book.drop());
  await press('p');
  await p.locator('[data-do="travel"]').click();
  await press('Escape');
  assert.equal(await menu(), 'pause');
  await press('p');
  for (const id of ['copper','hushwood','star','academy','saltwind','inn','cider','bellbridge']) {
    await press('m');
    assert.equal(await menu(),'travel');
    await p.locator('[data-stop="'+id+'"]').click();
    assert.equal(await menu(), null);
    assert.equal(await p.evaluate(() => lab.vale.site), id);
  }
  assert.equal(await p.evaluate(() => lab.sound.quiet), false);
  await press('m');
  await p.waitForFunction(() => document.querySelector('.st-art')?.naturalWidth > 0);
  for (const [width,height] of [[1280,720],[1920,1080],[1024,768],[800,450],[390,844],[320,680]]) {
    await p.setViewportSize({width,height});
    const overlaps = await p.evaluate(() => {
      const items = [...document.querySelectorAll('.st-pin,.st-switch,.st-player')];
      const frame = document.querySelector('.st-frame').getBoundingClientRect();
      // The current label expands to include its distance. Exercise every one.
      return items.filter(b => b.dataset.stop).some(pin => {
        pin.focus({preventScroll:true});
        const bounds = items.map(b => b.getBoundingClientRect());
        return bounds.some((a,i) => a.left<frame.left || a.right>frame.right || bounds.slice(i+1).some(b =>
          a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top));
      });
    });
    assert(!overlaps, 'Map controls overlap at '+width+'x'+height);
  }
  await p.setViewportSize({width:1280,height:720});
  await p.locator('.st-switch').click();
  await press('Enter');
  assert(await p.locator('.st-switch').isVisible(), 'Stay here should be selected by default');
  await p.locator('.st-switch').click();
  await p.locator('.st-go').click();
  await p.waitForURL(u => u.searchParams.get('map')==='meadow');
  await start();
  await press('m');
  await p.locator('.st-go').click();
  await p.waitForURL(u => !u.searchParams.has('map'));
  await ready();
  assert.equal(await p.evaluate(() => lab.vale.site), 'bellbridge');
  assert.deepEqual(calls('mode_chosen'), [{ mode:'sandbox', sandbox_map:'bellwater' }]);
  assert.deepEqual(calls('game_ready').map(e => e.sandbox_map), [undefined,'bellwater','meadow','bellwater']);
  assert.deepEqual(calls('sandbox_started').map(e => e.sandbox_map), ['bellwater','meadow']);
  assert.deepEqual(calls('sandbox_map_opened').map(e => e.sandbox_map), ['bellwater','meadow']);
  assert.deepEqual(calls('sandbox_travel').map(e => e.destination), ['inn']);
  assert.deepEqual(calls('sandbox_ended').map(e => [e.why,e.to_map]), [['switch','meadow'],['switch','bellwater']]);
  assert.equal(calls('sandbox_ended')[0].destinations, 8);
  assert.equal(calls('sandbox_ended')[0].travels, 9);
  assert(events.every(e => Object.keys(e.props).length <= 12));
  assert.deepEqual(errors, []);
  console.log('Title, HUD, Xbox, PlayStation, book, pause, all eight stops, six sizes and Meadow return passed.');
} finally {
  await browser.close();
}
