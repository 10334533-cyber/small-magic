// Run with node --test tools/mobile-audio-check.mjs (no game assets needed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as turn } from 'node:timers/promises';
import { createSandboxAudio, startWhenDecoded } from '../src/sandbox-audio.js';

const sample = { numberOfChannels: 2, length: 128, duration: 1.5 };
const mockBank = (t, options = {}) => {
  const requests = [], buffers = {}, back = {};
  const names = ['page','leaf','click','bubbles','balafon','wind','birds','grassy','grassstep1','glint','wardhum','shock','treetops','gale','slam','creaks','broken','hit'];
  let active = 0, peak = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    requests.push(url);
    if (url.endsWith('manifest.json')) return { ok: true, json: async () => names };
    return { ok: true, arrayBuffer: async () => url };
  });
  const ctx = {
    sampleRate: 32000,
    async decodeAudioData(url) {
      peak = Math.max(++active, peak);
      await turn();
      active--;
      if (url.includes('broken')) throw Error('Invalid sample');
      return sample;
    },
  };
  const bank = createSandboxAudio({ ctx, buffers, back, purpleMusic: true, ...options });
  return { bank, requests, buffers, back, peak: () => peak };
};
async function idle(bank) {
  for (let n = 0; n < 100 && bank.stats().pending; n++) await turn();
  assert.equal(bank.stats().pending, 0);
}

test('initial layers, demand priority, selection, duplicate and failed requests', async t => {
  const { bank, requests, buffers, peak } = mockBank(t, { loadout: ['purple', 'smite', 'domain'] });
  await bank.ready;
  await idle(bank);
  for (const name of ['purpleScore','glint','shock','page','birds','wind','grassy']) assert(buffers[name], name);
  for (const name of ['riftChoir','doomyell-1','creaks','treetops']) assert(!buffers[name], name);
  assert.equal(peak(), 2);
  assert.equal(new Set(requests).size, requests.length);
  bank.prepare('rift');
  const choir = bank.request('riftChoir');
  assert.equal(bank.request('riftChoir'), choir);
  await choir;
  await idle(bank);
  assert.equal(requests.filter(u => u.includes('agnus-dei')).length, 1);
  assert.equal(await bank.request('missing'), null);
  assert.equal(await bank.request('broken'), null);
  assert.equal(await bank.request('broken'), null);
  assert.equal(requests.filter(u => u.includes('broken')).length, 1);
  assert.equal(bank.stats().failures, 1);
  assert.equal(await bank.request('hit'), sample);
});

test('mobile title requests just menu and wind, then warms in-page duels once', async t => {
  const announcer = ['round-1','round-2','round-3','final-round','fight','you-win','you-lose'];
  const { bank, requests, buffers, peak } = mockBank(t, { announcer });
  await bank.ready;
  await idle(bank);
  assert(bank.menuOnly);
  assert.deepEqual(Object.keys(buffers).sort(), ['balafon','bubbles','click','leaf','page','wind']);
  bank.prepareDuel();
  bank.prepareDuel();
  assert(!bank.menuOnly);
  await bank.request('announce-round-1');
  await idle(bank);
  for (const name of announcer) assert(buffers['announce-' + name]);
  for (const name of ['grassstep1','birds','wardhum','shock']) assert(buffers[name]);
  assert.equal(requests.length, new Set(requests).size);
  assert(peak() <= 2);
});

test('duel launched before the title finishes loading still receives its calls', async t => {
  const { bank, requests, buffers } = mockBank(t, { announcer: ['round-1','fight'] });
  bank.prepareDuel();
  await bank.ready;
  await idle(bank);
  assert(buffers.page && buffers.birds && buffers['announce-round-1'] && buffers['announce-fight']);
  assert.equal(requests.length, new Set(requests).size);
});

test('ambience survives cache pressure and reversed clips are accounted together', async t => {
  const { bank, buffers, back } = mockBank(t, { budget: 6 * 1024 });
  await bank.ready;
  await idle(bank);
  await bank.request('gale');
  back.gale = sample;
  bank.account('gale');
  for (const name of ['hit','creaks','shock']) await bank.request(name);
  assert(!buffers.gale && !back.gale);
  for (const name of ['wind', 'grassy', 'birds']) assert(buffers[name]);
  assert(bank.stats().evictions > 0);
  assert(bank.stats().decodedBytes <= 6 * 1024);
});

test('bare game omits recording pack and optional scores', async t => {
  const { bank, requests, buffers } = mockBank(t, { bare: true, purpleMusic: false, loadout: ['purple'] });
  await bank.ready;
  await idle(bank);
  assert.equal(requests.length, 5);
  assert(requests.every(name => name.startsWith('sfx/step')));
  assert(buffers.free1 && buffers.free5);
  assert.equal(bank.available('wardhum'), false);
});

test('a delayed start retains playback position, pending stop and onended', async () => {
  const ctx = { currentTime: 4 }, calls = [];
  const source = { start: (...args) => calls.push(args), stop: t => calls.push(t), playbackRate: {} };
  const clip = startWhenDecoded(Promise.resolve(sample), source, ctx, 3.75, .125, 2, false);
  clip.stop(4.35);
  clip.onended = () => calls.push('ended');
  await turn();
  assert.deepEqual(calls, [[4,.625],4.35]);
  source.onended();
  assert.equal(calls.at(-1),'ended');
});

test('an expired, missing or interrupted clip never begins later', async () => {
  for (const [b, start, loop] of [[sample, 0, false],[null, 3, false],[sample, 4, true]]) {
    const ctx = { currentTime: 4 };
    let ended = false;
    const clip = startWhenDecoded(Promise.resolve(b), {start: () => assert.fail('late sound')}, ctx, start, 0, 1, loop);
    if (loop) clip.stop(4);
    clip.onended = () => { ended = true; };
    await turn();
    assert(ended);
  }
});
