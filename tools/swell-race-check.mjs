// The sound card's clock runs on its own thread and can tick between a sound reading the time and its gain being made,
// so a swell can be asked for a moment before what the new gain already holds. Every jump's frame was lost to it
// in those browsers. Here the page is told a time a little behind the card's, which is that race every time, and jumps.
// (Some browsers make a gain's level, set, a timed event at the card's next moment: theirs is the event a swell then
// overlaps. This one does not any more, so the page is given theirs.)
//   node tools/swell-race-check.mjs [http://localhost:5897/]
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
let ok = false;
try {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)));
  // (what goes wrong in a frame is caught, said to the room's log and to the console, and the next frame goes on)
  p.on('console', (m) => { if (m.type() === 'error' && /^frame:/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await p.addInitScript(() => {
    const real = Object.getOwnPropertyDescriptor(BaseAudioContext.prototype, 'currentTime').get;
    Object.defineProperty(BaseAudioContext.prototype, 'currentTime', { get() { return Math.max(0, real.call(this) - 0.01); } });
    const make = BaseAudioContext.prototype.createGain, level = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value');
    BaseAudioContext.prototype.createGain = function () { const g = make.call(this); g.gain.card = this; return g; };
    Object.defineProperty(AudioParam.prototype, 'value', { get: level.get, set(v) { level.set.call(this, v); if (this.card) this.setValueAtTime(v, real.call(this.card) + 128 / this.card.sampleRate); } });
  });
  await p.goto(`${url}?test=1&nopad`);
  await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
  await p.evaluate(() => window.lab.menu.run({ do: 'practise' }));
  await p.waitForFunction(() => window.lab.duel?.game.phase === 'fight', null, { timeout: 60000 });
  await p.evaluate(() => { window.lab.duel.mind.asleep = true; });
  for (let i = 0; i < 6; i++) { await p.keyboard.down('Space'); await p.waitForTimeout(120); await p.keyboard.up('Space'); await p.waitForTimeout(900); }
  const heard = await p.evaluate(() => window.lab.sound?.ctx?.state ?? 'unknown');
  ok = !errors.length;
  console.log(ok ? 'ok  ' : 'FAIL', `six jumps with the sound card (${heard}) a moment ahead of the page`, errors.join(' | '));
} finally { await b.close(); }
process.exit(ok ? 0 : 1);
