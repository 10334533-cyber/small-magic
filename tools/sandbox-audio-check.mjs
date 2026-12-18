// Check both a new origin with no autoplay permission and a host that allows
// autoplay. Real audio elements, decode, navigation and Web Audio clocks.
// Only the headless browser output is muted. Run against a local build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
guard(chromium);

const port = Number(process.argv[2] ?? '5567');
assert(Number.isInteger(port) && port > 1023 && port < 65536);
const base = 'http://127.0.0.1:' + port + '/';

for (const policy of ['document-user-activation-required','no-user-gesture-required']) {
  const blocked = policy === 'document-user-activation-required';
  const browser = await chromium.launch({ headless:true, channel:'chrome',
    args:['--mute-audio','--disable-background-networking','--autoplay-policy=' + policy] });
  try {
    const p = await browser.newPage({ serviceWorkers:'block', viewport:{width:1024,height:664} });
    const errors = [], plays = [], ready = [];
    p.on('pageerror', error => errors.push(error.message));
    await p.route('**/*', r => /^(blob|data):/.test(r.request().url()) || r.request().url().startsWith(base) ? r.continue() : r.abort());
    await p.routeWebSocket('**/*', ws => ws.close());
    // Evaluating in the page before the menu appears can give it user
    // activation and hide the very failure we are testing.
    await p.addInitScript(() => {
      const report = (kind, state) => console.log('score-check ' + JSON.stringify({kind, sandbox:location.search.includes('sandbox'), ...state}));
      const AudioElement = window.Audio;
      window.Audio = function(...args) {
        const a = new AudioElement(...args);
        a.addEventListener('playing', () => {
          if (a.src.endsWith('achaidh-cheide.ogg')) report('playing', {at:a.currentTime, volume:a.volume});
        });
        return a;
      };
      const poll = setInterval(() => {
        if (!window.lab?.ready) return;
        clearInterval(poll);
        report('ready', lab.music.state);
      }, 100);
    });
    p.on('console', m => {
      if (!m.text().startsWith('score-check ')) return;
      const entry = JSON.parse(m.text().slice(12));
      (entry.kind === 'ready' ? ready : plays).push(entry);
    });
    const loaded = () => p.waitForEvent('console', {predicate:m => m.text().startsWith('score-check {"kind":"ready"'), timeout:90000});
    await Promise.all([loaded(), p.goto(base)]);
    assert.equal(ready[0].paused, blocked);
    if (blocked) assert.equal(ready[0].volume, 0);
    await p.waitForTimeout(500);
    await Promise.all([loaded(), p.locator('[data-do=sandbox]:visible').click({delay:250})]);
    assert.equal(ready[1].sandbox, true);
    assert.equal(plays.some(x => !x.sandbox), !blocked, 'Unexpected title playback on first pointerdown');
    const arrival = plays.find(x => x.sandbox);
    assert(arrival, 'No music while the sandbox is loading');
    assert.equal(arrival.volume, 0, 'Music did not fade in from silence');
    if (!blocked) assert(arrival.at >= ready[0].at - .1, 'Title piece restarted');
    await p.waitForFunction(() => lab.music.state.paused && lab.music.state.volume === 0 && lab.sound.ctx.state === 'running');
    assert.equal(await p.evaluate(() => sessionStorage.getItem('small-magic.sandbox-score')), null);
    await p.mouse.click(510,350);
    await p.waitForFunction(() => document.pointerLockElement);
    assert(await p.evaluate(() => lab.music.state.paused && lab.sound.ctx.state === 'running'));
    assert.deepEqual(errors, []);
    console.log(policy, 'passed');
  } finally {
    await browser.close();
  }
}
