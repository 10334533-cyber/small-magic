import { readFileSync, existsSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const args = process.argv.slice(2);
const val = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const url = val('url', 'http://127.0.0.1:5550/');
const selfTest = args.includes('--self-test');
const wait = Math.max(30000, Number(val('ready-wait', '90000')) || 90000);
const waitMs = Math.max(0, Number(val('wait', '1200')) || 1200);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.bin': 'application/octet-stream',
};

async function runAudit(targetUrl) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME,
    headless: true,
    args: ['--mute-audio', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-gpu'],
  });
  const errors = [];
  const results = [];
  const fail = (label, detail) => results.push({ ok: false, label, detail });
  const pass = (label, detail) => results.push({ ok: true, label, detail });

  const hookErrors = (page, tag) => {
    page.on('pageerror', (e) => errors.push(`${tag}:pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) errors.push(`${tag}:console: ${m.text()}`); });
    page.on('response', (res) => { if (res.status() >= 400 && !/\/(?:people\/wizard\.glb|book\/study-[a-z0-9-]+\.webp)$/i.test(res.url())) errors.push(`${tag}:http${res.status()}: ${res.url()}`); });
  };

  try {
    const capCtx = await browser.newContext();
    const capPage = await capCtx.newPage();
    hookErrors(capPage, 'capture');
    const capUrl = new URL(targetUrl);
    capUrl.search = '?capture&nopad&nosound';
    await capPage.goto(capUrl.toString());
    await capPage.waitForFunction(() => Boolean(document.querySelector('.failed')) || window.lab?.ready === true, null, { timeout: wait });
    const capSnap = await capPage.evaluate(() => window.lab?.telemetry?.snapshot?.());
    if (capSnap && capSnap.enabled === false) pass('capture-disabled', 'telemetry.enabled === false under ?capture');
    else fail('capture-disabled', `expected enabled=false under ?capture, got ${JSON.stringify(capSnap)}`);
    await capCtx.close();

    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const p = await ctx.newPage();
    hookErrors(p, 'play');
    await p.goto(targetUrl);
    await p.waitForSelector('#launch:not(.gone) button', { timeout: 15000 });
    const mainBtns = await p.locator('#launch button').allTextContents();
    if (/Play now/i.test(mainBtns[0] || '') && mainBtns.some((t) => /boss of the day/i.test(t))) pass('launcher-play-now', `${mainBtns[0]} | ${mainBtns[1]}`);
    else fail('launcher-play-now', `first lines: ${JSON.stringify(mainBtns.slice(0, 2))}`);
    await p.locator('#launch button', { hasText: 'Fight a boss' }).click();
    await p.locator('#launch button', { hasText: 'Mahoraga' }).click();
    await p.waitForTimeout(1500);
    const clickAt = await p.evaluate(() => performance.now());
    await p.locator('#launch button', { hasText: 'The meadow' }).click();

    await p.waitForFunction(() => Boolean(document.querySelector('.failed')) || (window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden), null, { timeout: wait });
    await p.mouse.click(640, 360);
    await p.waitForTimeout(350);
    await p.keyboard.down('KeyW');
    await p.waitForTimeout(250);
    await p.keyboard.up('KeyW');
    await p.keyboard.press('Digit2');
    await p.mouse.click(640, 360);
    await p.waitForTimeout(waitMs);
    await p.waitForFunction(() => window.lab?.mahoraga?.wild?.phase === 'fight', null, { timeout: 20000 });
    await p.waitForTimeout(2200);

    const snap1 = await p.evaluate(() => window.lab?.telemetry?.snapshot?.());
    if (snap1?.enabled && snap1.stage === 'play') pass('launcher-to-play', `entry=${snap1.entryKey} stage=${snap1.stage} loadMs=${snap1.tech?.loadMs}`);
    else fail('launcher-to-play', `bad stage/enabled: ${JSON.stringify(snap1)}`);

    const loadMs1 = Number(snap1?.tech?.loadMs) || 0;
    if (loadMs1 > 0 && loadMs1 < (await p.evaluate(() => performance.now())) - clickAt + 200 && loadMs1 < (await p.evaluate(() => performance.now())) - 1300) pass('load-time-from-choice', `loadMs=${loadMs1} counted from the choice, not from the page`);
    else fail('load-time-from-choice', `loadMs=${loadMs1} clickAt=${Math.round(clickAt)}`);

    if (snap1?.entryKey === 'boss:mahoraga:meadow') pass('entry-key', snap1.entryKey);
    else fail('entry-key', `expected boss:mahoraga:meadow, got ${snap1?.entryKey}`);

    const castTotal = Object.values(snap1?.spells?.casts || {}).reduce((a, b) => a + b, 0);
    const selectTotal = Object.values(snap1?.spells?.selects || {}).reduce((a, b) => a + b, 0);
    if (castTotal >= 1 && selectTotal >= 1) pass('spell-tracking', `casts=${castTotal} selects=${selectTotal}`);
    else fail('spell-tracking', `expected casts>=1 & selects>=1, got casts=${castTotal} selects=${selectTotal}`);

    if ((snap1?.activeSec || 0) >= 2 && (snap1?.visibleSec || 0) >= snap1.activeSec) pass('active-clock', `active=${snap1.activeSec}s visible=${snap1.visibleSec}s`);
    else fail('active-clock', `clock did not tick properly: active=${snap1?.activeSec} visible=${snap1?.visibleSec}`);

    if (!snap1?.returning) pass('first-visit-flag', 'returning=false on fresh storage');
    else fail('first-visit-flag', 'expected returning=false on fresh storage');

    await p.reload();
    await p.waitForFunction(() => Boolean(document.querySelector('.failed')) || (window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden), null, { timeout: wait });
    await p.mouse.click(640, 360);
    await p.waitForTimeout(1800);

    const snap2 = await p.evaluate(() => window.lab?.telemetry?.snapshot?.());
    if ((snap2?.activeSec || 0) > (snap1?.activeSec || 0)) pass('reload-accumulation', `continued ${snap1.activeSec}s -> ${snap2.activeSec}s`);
    else fail('reload-accumulation', `expected accumulation across reload: ${snap1?.activeSec} -> ${snap2?.activeSec}`);

    await ctx.close();

    const retCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const rp = await retCtx.newPage();
    hookErrors(rp, 'ret');
    await rp.addInitScript(() => { localStorage.setItem('small-magic.mahoraga', '{"tamed":true}'); });
    const retUrl = new URL(targetUrl);
    retUrl.search = '?sandbox=1&mode=dummy&map=meadow';
    await rp.goto(retUrl.toString());
    await rp.waitForFunction(() => Boolean(document.querySelector('.failed')) || window.lab?.ready === true, null, { timeout: wait });
    const snapRet = await rp.evaluate(() => window.lab?.telemetry?.snapshot?.());
    if (snapRet?.returning === true) pass('returning-save-flag', 'returning=true when prior Mahoraga save exists');
    else fail('returning-save-flag', `expected returning=true with prior save, got ${snapRet?.returning}`);
    await retCtx.close();

    const guestCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await guestCtx.addInitScript(() => {
      window.patch = {
        version: 1,
        getPlayer: async () => (sessionStorage.getItem('mock_si') === '1' ? { id: 'mock-p1', handle: 'wiz', name: 'Wiz' } : null),
        signIn: async () => { sessionStorage.setItem('mock_si', '1'); location.reload(); return null; },
        saves: {
          async get() { return JSON.parse(sessionStorage.getItem('mock_save') || 'null'); },
          async update(k, fn) {
            const next = fn(JSON.parse(sessionStorage.getItem('mock_save') || 'null'));
            sessionStorage.setItem('mock_save', JSON.stringify(next));
            return next;
          },
        },
        addEventListener() {},
        rooms: null,
      };
    });
    const gp = await guestCtx.newPage();
    hookErrors(gp, 'guest');
    await gp.goto(targetUrl);
    await gp.waitForSelector('#launch:not(.gone) button', { timeout: 20000 });
    const guestMainFit = await gp.evaluate(() => {
      const body = document.querySelector('#launch .body');
      const btns = [...document.querySelectorAll('#launch button')];
      const lastRect = btns[btns.length - 1]?.getBoundingClientRect() ?? null;
      return {
        count: btns.length,
        hasSignIn: btns.some((b) => /Sign in with Patch/i.test(b.textContent || '')),
        scrollH: body?.scrollHeight ?? 0,
        clientH: body?.clientHeight ?? 0,
        lastBottom: Math.round(lastRect?.bottom ?? 9999),
      };
    });
    if (guestMainFit.hasSignIn && guestMainFit.scrollH <= guestMainFit.clientH + 2 && guestMainFit.lastBottom <= 720) {
      pass('guest-launcher-fits-720p', `${guestMainFit.count} lines, bottom=${guestMainFit.lastBottom}px, scroll=${guestMainFit.scrollH}/${guestMainFit.clientH}`);
    } else {
      fail('guest-launcher-fits-720p', JSON.stringify(guestMainFit));
    }
    await gp.locator('#launch button', { hasText: 'Fight a boss' }).click();
    await gp.waitForTimeout(300);

    mkdirSync(resolve('shots/telemetry'), { recursive: true });
    const guestBtnsEn = await gp.locator('#launch button').allTextContents();
    await gp.screenshot({ path: 'shots/telemetry/guest-bosses-en.png' });

    await gp.locator('#lang button', { hasText: '中文' }).click();
    await gp.waitForTimeout(250);
    const guestBtnsZh = await gp.locator('#launch button').allTextContents();
    await gp.screenshot({ path: 'shots/telemetry/guest-bosses-zh.png' });

    await gp.locator('#lang button', { hasText: 'Español' }).click();
    await gp.waitForTimeout(250);
    const guestBtnsEs = await gp.locator('#launch button').allTextContents();
    await gp.screenshot({ path: 'shots/telemetry/guest-bosses-es.png' });

    await gp.locator('#lang button', { hasText: 'English' }).click();
    await gp.waitForTimeout(250);
    const guestBtnsBack = await gp.locator('#launch button').allTextContents();

    const mahRow = guestBtnsEn.find((t) => /Mahoraga/i.test(t)) || '';
    const carRow = guestBtnsEn.find((t) => /Carmilla/i.test(t)) || '';
    const lockedCountEn = guestBtnsEn.filter((t) => /sign in free to unlock/i.test(t)).length;
    const lockedCountZh = guestBtnsZh.filter((t) => /免费登录解锁/.test(t)).length;
    const lockedCountEs = guestBtnsEs.filter((t) => /inicia sesión gratis para desbloquear/i.test(t)).length;
    const roundTripOk = JSON.stringify(guestBtnsEn) === JSON.stringify(guestBtnsBack);

    if (!/sign in/i.test(mahRow) && /sign in free to unlock/i.test(carRow) && lockedCountEn === 4) {
      pass('guest-demo-lock', 'Mahoraga free, 4 bosses locked for Patch guest');
    } else {
      fail('guest-demo-lock', `mah="${mahRow}" car="${carRow}" count=${lockedCountEn}`);
    }

    if (lockedCountZh === 4 && lockedCountEs === 4 && roundTripOk) {
      pass('guest-i18n-roundtrip', 'ZH=4, ES=4, EN round-trip identical');
    } else {
      fail('guest-i18n-roundtrip', `zh=${lockedCountZh} es=${lockedCountEs} roundTrip=${roundTripOk}`);
    }

    await Promise.all([
      gp.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
      gp.locator('#launch button', { hasText: 'Carmilla' }).click(),
    ]);
    await gp.waitForSelector('#launch .page', { timeout: 15000 }).catch(() => {});
    await gp.waitForTimeout(450);
    const afterSignIn = await gp.evaluate(() => ({
      search: location.search,
      pageTitle: document.querySelector('#launch .page')?.textContent || '',
      hasBegin: Boolean(document.getElementById('begin')),
    }));
    await gp.waitForTimeout(600);
    const signIns = await gp.evaluate(() => window.__grimoireTelemetry?.snapshot?.().signIns ?? []);
    if (signIns.some((r) => r.where === 'launch_carmilla' && r.ok === true)) pass('signin-result', `recorded ${JSON.stringify(signIns)}`);
    else fail('signin-result', `expected launch_carmilla ok after reload, got ${JSON.stringify(signIns)}`);
    if (/boss=carmilla/.test(afterSignIn.search) || /Carmilla/i.test(afterSignIn.pageTitle)) {
      pass('signin-auto-resume', `resumed straight to Carmilla (${afterSignIn.pageTitle || afterSignIn.search})`);
    } else {
      fail('signin-auto-resume', `expected Carmilla after sign-in, got ${JSON.stringify(afterSignIn)}`);
    }

    await guestCtx.close();

    const bookCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await bookCtx.addInitScript(() => {
      if (!sessionStorage.getItem('seeded_bar')) {
        sessionStorage.setItem('seeded_bar', '1');
        localStorage.setItem('grimoire.bar', JSON.stringify(['carmilla', 'lize', 'earth', 'barrier', 'sky', 'domain', 'zoltraak', 'limitless', 'time']));
      }
      window.patch = {
        version: 1,
        getPlayer: async () => null,
        signIn: async () => { location.reload(); return null; },
        saves: { async get() { return null; }, async update() { return null; } },
        addEventListener() {},
        rooms: null,
      };
    });
    const bp = await bookCtx.newPage();
    hookErrors(bp, 'book');
    const bookUrl = new URL(targetUrl);
    bookUrl.search = '?sandbox=1&mode=dummy&map=meadow';
    await bp.goto(bookUrl.toString());
    await bp.waitForFunction(() => Boolean(document.querySelector('.failed')) || (window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden), null, { timeout: wait });
    await bp.mouse.click(640, 360);
    await bp.waitForTimeout(450);

    const barState = await bp.evaluate(() => ({
      barKeys: window.lab?.spells?.bar?.map((i) => window.lab.SPELLS[i]?.key) ?? [],
      carmillaLocked: window.lab?.account?.bossLocked?.('carmilla'),
      lizeLocked: window.lab?.account?.bossLocked?.('lize'),
      kingLocked: window.lab?.account?.bossLocked?.('king'),
      briarLocked: window.lab?.account?.bossLocked?.('briar'),
      mahoragaLocked: window.lab?.account?.bossLocked?.('mahoraga'),
      earthLocked: window.lab?.account?.bossLocked?.('earth'),
      fireLocked: window.lab?.account?.bossLocked?.('fire'),
    }));
    const lockedOnBar = barState.barKeys.filter((k) => ['lize', 'king', 'briar', 'carmilla'].includes(k));
    const keepsUnlocked = ['earth', 'barrier', 'sky', 'domain', 'zoltraak', 'limitless', 'time'].every((k) => barState.barKeys.includes(k));
    if (barState.carmillaLocked === true && barState.lizeLocked === true && barState.kingLocked === true && barState.briarLocked === true
      && barState.mahoragaLocked === false && barState.earthLocked === false && barState.fireLocked === false
      && lockedOnBar.length === 0 && keepsUnlocked) {
      pass('guest-bar-sanitized', `bar=[${barState.barKeys.join(',')}]`);
    } else {
      fail('guest-bar-sanitized', `unexpected bar/lock state: ${JSON.stringify(barState)}`);
    }

    await bp.keyboard.press('Tab');
    await bp.waitForTimeout(450);
    const carmillaTarget = await bp.evaluate(() => {
      const ent = [...document.querySelectorAll('#book .pg.l .ent')].find((e) => /Carmilla/i.test(e.textContent || ''));
      if (!ent) return null;
      const r = ent.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height * 0.42];
    });
    if (carmillaTarget) {
      for (let step = 0; step < 12; step++) {
        const pt = await bp.evaluate(() => window.lab?.book?.point ?? null);
        if (!pt) break;
        const dx = carmillaTarget[0] - pt.x;
        const dy = carmillaTarget[1] - pt.y;
        await bp.evaluate(([x, y]) => window.lab.book.steer(x, y, null, 0.016), [step === 11 ? dx : dx * 0.35, step === 11 ? dy : dy * 0.35]);
        await bp.waitForTimeout(25);
      }
      await bp.waitForTimeout(350);
      await bp.screenshot({ path: 'shots/telemetry/guest-book-locked.png' });
      const studyState = await bp.evaluate(() => ({
        shown: window.lab?.book?.shown,
        atKey: window.lab?.SPELLS?.[window.lab?.book?.at ?? -1]?.key ?? '',
        rightText: document.querySelector('#book .pg.r')?.textContent || '',
      }));
      await bp.mouse.click(carmillaTarget[0], carmillaTarget[1]);
      await bp.waitForTimeout(350);
      const afterBookClick = await bp.evaluate(() => {
        const lobby = document.getElementById('lobby');
        return {
          bookShown: window.lab?.book?.shown,
          barKeys: window.lab?.spells?.bar?.map((i) => window.lab.SPELLS[i]?.key) ?? [],
          lobbyVisible: Boolean(lobby && !lobby.hidden && !lobby.classList.contains('gone')),
          lobbyTitle: lobby?.querySelector('.page')?.textContent || '',
          lobbyBtns: [...(lobby?.querySelectorAll('button') ?? [])].map((b) => b.textContent || ''),
        };
      });
      const hasUnlockText = /sign in free to unlock/i.test(studyState.rightText);
      const openedUnlockMenu = afterBookClick.bookShown === false
        && !afterBookClick.barKeys.includes('carmilla')
        && afterBookClick.lobbyVisible
        && /Carmilla/i.test(afterBookClick.lobbyTitle)
        && afterBookClick.lobbyBtns.some((t) => /Sign in free & fight now/i.test(t));
      if (hasUnlockText && openedUnlockMenu) {
        pass('guest-book-summon-lock', 'Carmilla locked in Spellbook, click opens unlock prompt');
      } else {
        fail('guest-book-summon-lock', `study=${JSON.stringify(studyState)} afterClick=${JSON.stringify(afterBookClick)}`);
      }
    } else {
      fail('guest-book-summon-lock', 'Carmilla entry not found on Spellbook page 1');
    }

    await bookCtx.close();

    const nudgeCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await nudgeCtx.addInitScript(() => {
      window.patch = {
        version: 1,
        getPlayer: async () => null,
        signIn: async () => null,
        saves: { async get() { return null; }, async update() { return null; } },
        addEventListener() {},
        rooms: null,
      };
    });
    const np = await nudgeCtx.newPage();
    hookErrors(np, 'nudge');
    const nudgeUrl = new URL(targetUrl);
    nudgeUrl.search = '?sandbox=1&mode=dummy&map=meadow';
    await np.goto(nudgeUrl.toString());
    await np.waitForFunction(() => Boolean(document.querySelector('.failed')) || (window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden), null, { timeout: wait });
    await np.mouse.click(640, 360);
    await np.waitForTimeout(600);
    const early = await np.evaluate(() => Boolean(document.getElementById('nudge')));
    await np.evaluate(() => { window.lab.nudge.play = 200; });
    await np.waitForTimeout(1400);
    const nudgeState = await np.evaluate(() => {
      const el = document.getElementById('nudge');
      const cs = el ? getComputedStyle(el) : null;
      return {
        text: el?.textContent || '',
        on: Boolean(el?.classList.contains('on')),
        pe: cs?.pointerEvents || '',
        fontSize: cs ? parseFloat(cs.fontSize) : 0,
      };
    });
    await np.screenshot({ path: 'shots/telemetry/guest-nudge.png' });
    if (!early && /4 more bosses/i.test(nudgeState.text) && /pause menu/i.test(nudgeState.text) && nudgeState.on && nudgeState.pe === 'none' && nudgeState.fontSize >= 11) {
      pass('sandbox-nudge', `${nudgeState.text} (pe=${nudgeState.pe}, fs=${nudgeState.fontSize.toFixed(1)}px)`);
    } else {
      fail('sandbox-nudge', `early=${early} ${JSON.stringify(nudgeState)}`);
    }
    await np.keyboard.press('KeyP');
    await np.waitForTimeout(500);
    const pauseBtns = await np.evaluate(() => [...(document.getElementById('lobby')?.querySelectorAll('button') ?? [])].map((b) => b.textContent || ''));
    if (/Sign in with Patch/i.test(pauseBtns[0] || '')) pass('nudge-pause-first', pauseBtns[0]);
    else fail('nudge-pause-first', JSON.stringify(pauseBtns.slice(0, 3)));
    await np.locator('#lobby button', { hasText: 'Sign in with Patch' }).click();
    await np.waitForTimeout(400);
    await np.locator('#lobby button', { hasText: 'Sign in with Patch' }).click();
    await np.waitForTimeout(3000);
    const nudgeSignIns = await np.evaluate(() => window.__grimoireTelemetry?.snapshot?.().signIns ?? []);
    if (nudgeSignIns.filter((r) => r.where === 'nudge_pause' && r.ok === false).length === 2) pass('signin-cancel-recorded', JSON.stringify(nudgeSignIns));
    else fail('signin-cancel-recorded', JSON.stringify(nudgeSignIns));
    await nudgeCtx.close();

    const afterCtx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await afterCtx.addInitScript(() => {
      if (!localStorage.getItem('grimoire.bests')) localStorage.setItem('grimoire.bests', JSON.stringify({ mahoraga: 500993999989971 }));
      window.patch = {
        version: 1,
        getPlayer: async () => (sessionStorage.getItem('mock_si') === '1' ? { id: 'mock-p2', handle: 'wiz2' } : null),
        signIn: async () => { sessionStorage.setItem('mock_si', '1'); location.reload(); return null; },
        score: async (stat, val) => { sessionStorage.setItem('mock_posted', JSON.stringify({ stat, val })); return val; },
        leaderboard: async () => ({ entries: [], total: 0 }),
        saves: { async get() { return null; }, async update() { return null; } },
        addEventListener() {},
        rooms: {
          create: async () => ({
            send(m) {
              const arr = JSON.parse(sessionStorage.getItem('mock_sends') || '[]');
              arr.push({ bye: Boolean(m?.bye), final: Boolean(m?.final), stage: m?.stage });
              sessionStorage.setItem('mock_sends', JSON.stringify(arr));
            },
            on() {},
            leave() {},
          }),
        },
      };
    });
    const ap = await afterCtx.newPage();
    hookErrors(ap, 'after');
    const afterUrl = new URL(targetUrl);
    afterUrl.search = '?sandbox=1&mode=boss&boss=mahoraga&map=meadow';
    await ap.goto(afterUrl.toString());
    await ap.waitForFunction(() => Boolean(document.querySelector('.failed')) || (window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden), null, { timeout: wait });
    await ap.mouse.click(640, 360);
    await ap.waitForTimeout(600);
    await ap.evaluate(() => {
      window.lab.after({ grade: 'A', score: 500, better: false, time: 60, lost: 0.1, hits: 2, ally: false, parts: { won: 300, unhurt: 100, speed: 100 }, state: 'guest' });
    });
    await ap.waitForTimeout(500);
    const afterBtns = await ap.evaluate(() => [...(document.getElementById('lobby')?.querySelectorAll('button') ?? [])].map((b) => b.textContent || ''));
    await ap.screenshot({ path: 'shots/telemetry/guest-after-win.png' });
    if (/Sign in free & fight .+ now/i.test(afterBtns[0] || '') && !afterBtns.some((t) => /Sign in free to save progress/i.test(t))) pass('after-win-next-boss', afterBtns[0]);
    else fail('after-win-next-boss', JSON.stringify(afterBtns));
    await ap.locator('#lang button', { hasText: '中文' }).click().catch(() => {});
    await ap.waitForTimeout(300);
    const afterZh = await ap.evaluate(() => [...(document.getElementById('lobby')?.querySelectorAll('button') ?? [])].map((b) => b.textContent || ''));
    if (/免费登录并立即挑战/.test(afterZh[0] || '')) pass('after-win-next-boss-zh', afterZh[0]);
    else fail('after-win-next-boss-zh', JSON.stringify(afterZh.slice(0, 2)));
    await Promise.all([
      ap.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
      ap.locator('#lobby button').first().click(),
    ]);
    await ap.waitForFunction(() => window.lab?.ready === true && document.getElementById('begin') && !document.getElementById('begin').hidden, null, { timeout: wait }).catch(() => {});
    await ap.waitForTimeout(700);
    const resumedTo = await ap.evaluate(() => ({
      search: location.search,
      signIns: window.__grimoireTelemetry?.snapshot?.().signIns ?? [],
      posted: JSON.parse(sessionStorage.getItem('mock_posted') || 'null'),
      sends: JSON.parse(sessionStorage.getItem('mock_sends') || '[]'),
    }));
    if (/boss=(lize|king|briar|carmilla)/.test(resumedTo.search) && !/boss=mahoraga/.test(resumedTo.search) && resumedTo.signIns.some((r) => r.where === 'after_win_next' && r.ok)) pass('after-win-next-resume', JSON.stringify({ search: resumedTo.search, signIns: resumedTo.signIns }));
    else fail('after-win-next-resume', JSON.stringify(resumedTo));
    if (resumedTo.posted?.stat === 'boss-mahoraga' && !resumedTo.sends.some((m) => m.bye)) pass('after-win-reload-post-and-no-false-bye', JSON.stringify(resumedTo.posted));
    else fail('after-win-reload-post-and-no-false-bye', JSON.stringify(resumedTo));
    await ap.mouse.click(640, 360);
    await ap.waitForTimeout(400);
    await ap.keyboard.press('KeyP');
    await ap.waitForSelector('#lobby button[data-do="leave"]', { timeout: 10000 });
    await Promise.all([
      ap.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
      ap.locator('#lobby button[data-do="leave"]').click(),
    ]);
    await ap.waitForTimeout(400);
    const afterLeave = await ap.evaluate(() => ({ sends: JSON.parse(sessionStorage.getItem('mock_sends') || '[]') }));
    if (!afterLeave.sends.some((m) => m.bye)) pass('leave-to-title-no-false-bye', `pulses=${afterLeave.sends.length}, bye=0`);
    else fail('leave-to-title-no-false-bye', JSON.stringify(afterLeave));
    await afterCtx.close();
  } finally {
    await browser.close();
  }

  for (const r of results) {
    console.log(`${r.ok ? 'ok   ' : 'WRONG'} ${r.label} — ${r.detail}`);
  }
  console.log(errors.length ? `ERRORS:\n${[...new Set(errors)].join('\n')}` : 'no errors on the page');
  const bad = results.filter((r) => !r.ok).length + errors.length;
  return { bad, results, errors };
}

async function runSelfTest() {
  const brokenDist = resolve('shots/dist-telemetry');
  const root = existsSync(brokenDist) ? brokenDist : resolve('dist');
  const srv = createServer((req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[/\\]+/, '');
    if (!p || p.endsWith('/')) p += 'index.html';
    const f = join(root, p);
    try {
      let buf = readFileSync(f);
      if (p === 'index.html') {
        const str = buf.toString('utf8').replace('</body>', '<script>setInterval(() => { if (window.lab && window.lab.telemetry && !window.__brokeTel) { window.__brokeTel = true; window.lab.telemetry.snapshot = () => ({ enabled: true, stage: "broken", entryKey: "bad", activeSec: 0, visibleSec: 0, returning: true, spells: { casts: {}, selects: {} }, tech: {} }); } }, 50);</script></body>');
        buf = Buffer.from(str, 'utf8');
      }
      res.writeHead(200, { 'Content-Type': TYPES[extname(f).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(buf);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  try {
    console.log('Running self-test against injected broken telemetry...');
    const res = await runAudit(`http://127.0.0.1:${port}/`);
    if (res.bad > 0) {
      console.log(`self-test passed: caught ${res.bad} broken telemetry assertion(s)`);
      process.exit(0);
    }
    console.log('WRONG self-test: guard failed to fail on broken telemetry');
    process.exit(1);
  } finally {
    srv.close();
  }
}

if (selfTest) {
  await runSelfTest();
} else {
  const { bad } = await runAudit(url);
  process.exit(bad > 0 ? 1 : 0);
}
