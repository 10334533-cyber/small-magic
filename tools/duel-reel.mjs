// A reel of the duel played flat out: you and the rival both dashing whenever a charge is back and casting every spell
// the moment it is off its wait (the Chains into Zeus's Spear, the Cleave, the Constellation, Vermilion between),
// filmed through the game's own eye with the clock stepped by hand and the sound worked out offline (never played).
// Writes shots/reel/duel-reel.mp4 (silent) and shots/reel/duel-reel-sound.mp4.
//   node tools/duel-reel.mjs [http://localhost:5897/] [--seconds 40] [--size 1920x1080] [--seed 7] [--from 0]
// Against `pch dev <game> dist --port N`. Headless and muted.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const here = resolve(fileURLToPath(import.meta.url), '..', '..');
const args = process.argv.slice(2), flag = (n, f) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : f; };
const url = args.find((a) => a.startsWith('http')) ?? 'http://localhost:5897/';
const seconds = Number(flag('seconds', 40)), [W, H] = flag('size', '1920x1080').split('x').map(Number), seed = Number(flag('seed', 7));
const name = flag('name', 'duel-reel'), out = resolve(here, 'shots/reel'), frames = resolve(out, `frames-${name}`);
rmSync(frames, { recursive: true, force: true }); mkdirSync(frames, { recursive: true });
const log = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu'] });
const problems = [];
try {
  const p = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/404|429|GPU stall/.test(m.text())) problems.push(m.text().slice(0, 300)); });
  await p.goto(`${url}?test=1&capture&nopad&bot=${flag('bot', '0.5')}&sound=${seconds + 16}`);
  await p.waitForFunction(() => window.lab?.ready && window.lab.duel, null, { timeout: 180000 });
  await p.evaluate(([seed, right]) => {
    window.RIGHT = right;
    for (const id of ['hint', 'seek']) { const e = document.getElementById(id); if (e) e.style.display = 'none'; }
    const L = window.lab, D = L.duel, you = D.you, foe = D.foe;
    // (a seeded die, so that a take can be had again)
    let s = seed >>> 0; const R = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const move = { x: 0, y: 0 }; let jump = false;
    L.setInput(() => ({ move: { x: move.x, y: move.y }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: jump, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
    // you: what you are doing now, and for how long more
    const me = { act: null, t: 0, i: 0, side: 1, sideT: 0, dashT: 0, look: [0, 0], mash: 0, hide: 0, spot: null, spotT: 0, dir: 1 };
    const cam = L.camera, world = L.world;
    window.evs = []; let heardAt = 0, hpYou = you.hp, hpFoe = foe.hp;
    // where something is on the view, as turns from the middle of the look: x right, y down
    const ang = (p) => { cam.updateMatrixWorld(); const q = p.clone().applyMatrix4(cam.matrixWorldInverse); return [Math.atan2(q.x, -q.z), Math.atan2(-q.y, -q.z)]; };
    const view = () => { const half = (cam.fov * Math.PI) / 360; return { half, wide: Math.atan(Math.tan(half) * cam.aspect) }; };
    const aim = (lead = 0.25, jx = 0, jy = 0, quick = 10) => {
      const c = cam.position, f = foe.feet, v = foe.vel ?? { x: 0, z: 0 };
      const tx = f.x + v.x * lead, tz = f.z + v.z * lead, d = Math.hypot(tx - c.x, tz - c.z);
      // (as a hand does it: eased toward him, never quite on him at once, and wandering a little)
      const yaw = Math.atan2(tx - c.x, tz - c.z) + jx + me.look[0], pitch = Math.atan2(c.y - (f.y + 1.1), d) + jy + me.look[1];
      let dy = yaw - L.walker.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const k = 1 - Math.exp(-(1 / 60) * quick);
      L.walker.yaw += dy * k; L.walker.pitch += (Math.max(0.03, pitch) - L.walker.pitch) * k;
      return d;
    };
    // walking toward a place on the ground, whichever way you look
    const go = (gx, gz, pace = 1) => { const l = Math.hypot(gx, gz) || 1, y = L.walker.yaw, fx = Math.sin(y), fz = Math.cos(y); gx /= l; gz /= l; move.y = (gx * fx + gz * fz) * pace; move.x = (gx * -fz + gz * fx) * window.RIGHT * pace; };
    // a place near you with a stone between it and him
    const cover = () => {
      if (!world?.stoneRay) return null;
      let best = null, bd = 1e9;
      for (let a = 0; a < 16; a++) for (const r of [2.5, 4.5, 7]) {
        const x = you.feet.x + Math.cos(a * Math.PI / 8) * r, z = you.feet.z + Math.sin(a * Math.PI / 8) * r, y = world.ground(x, z) + 1.3;
        const ex = foe.chest.x - x, ey = foe.chest.y - y, ez = foe.chest.z - z, l = Math.hypot(ex, ey, ez);
        if (l < 6) continue;
        const o = you.chest.clone().set(x, y, z), dd = o.clone().set(ex / l, ey / l, ez / l);
        if (world.stoneRay(o, dd, l - 0.4) != null && r < bd) { bd = r; best = [x, z]; }
      }
      return best;
    };
    const free = () => !you.casting && !you.bound && you.hold < 0 && you.dash <= 0;
    const start = (act, t) => { me.act = act; me.t = t; me.i = 0; };
    const note = (e) => window.evs.push(e);
    window.go = go;
    window.bot = (dt) => {
      const g = D.game, fight = g.phase === 'fight' && !you.dead && !foe.dead;
      // what happened, for the cut
      if (g.heard.length < heardAt) heardAt = 0;
      for (const h of g.heard.slice(heardAt)) note(h);
      heardAt = g.heard.length;
      if (foe.hp < hpFoe - 0.5) note(`foe hurt ${Math.round(hpFoe - foe.hp)}`); if (you.hp < hpYou - 0.5) note(`you hurt ${Math.round(hpYou - you.hp)}`);
      hpFoe = foe.hp; hpYou = you.hp;
      // the rival: everything he has, the moment it is back, and dashing whenever he can
      for (const k of ['spear', 'chains', 'cleave', 'con', 'ver']) D.mind[k] = Math.min(D.mind[k] ?? 0, 0.2);
      D.mind.asleep = false; D.mind.calm = false;
      if (fight && foe.dashes > 0 && foe.dash <= 0 && !foe.casting && !foe.bound && R() < dt * 2.2) {
        const dx = you.feet.x - foe.feet.x, dz = you.feet.z - foe.feet.z, l = Math.hypot(dx, dz) || 1, side = R() < 0.5 ? 1 : -1, inward = l > 16 ? 0.5 : l < 8 ? -0.5 : 0;
        foe.wants.dash = true; foe.wants.way = [(-dz * side) / l + (dx / l) * inward, (dx * side) / l + (dz / l) * inward]; foe.wants.up = R() < 0.18;
      }
      if (!fight) { move.x = move.y = 0; jump = false; for (const k of ['ver', 'spear', 'chains', 'ward', 'cleave', 'con']) D.press(k, false); me.act = null; me.hide = 0; return; }
      const d = Math.hypot(foe.feet.x - you.feet.x, foe.feet.z - you.feet.z);
      me.look[0] += ((R() - 0.5) * 0.05 - me.look[0]) * 0.04; me.look[1] += ((R() - 0.5) * 0.03 - me.look[1]) * 0.04;
      // held in his Chains: the left button mashed, as fast as a hand can, to break out
      if (you.bound) {
        if (me.act) { for (const k of ['ver', 'spear', 'chains', 'ward', 'cleave', 'con']) D.press(k, false); me.act = null; }
        me.mash++; D.press('ver', me.mash % 4 < 2); aim(0.1); return;
      }
      // what is coming at you
      const fk = foe.kit, shotNear = (fk.ver.shots ?? []).some((s) => s.p.distanceTo(you.chest) < 5.5);
      const spearOn = (fk.smite.phase === 'thrown' || fk.smite.phase === 'planted') && fk.smite.centre && Math.hypot(you.feet.x - fk.smite.centre.x, you.feet.z - fk.smite.centre.z) < 7;
      const volley = fk.con.flying > 0 || foe.casting === 'con';
      // the Ward, up as his shots arrive (its first moment turns them), when the hands are not busy with a cut
      if (you.ward < 0 && you.wait.ward <= 0 && (shotNear || (spearOn && fk.smite.phase === 'planted')) && me.act !== 'cleave' && me.act !== 'combo' && me.act !== 'spear' && R() < 0.75) {
        if (me.act === 'ver' || me.act === 'con') { D.press(me.act, false); me.act = null; }
        D.press('ward', true); me.wardT = 0.35; note('ward');
      }
      if (me.wardT > 0 && (me.wardT -= dt) <= 0) D.press('ward', false);
      // moving: behind a stone while his volley is out or his Spear is coming, else round him at 10 to 18 m
      if ((volley || spearOn) && me.hide <= 0 && R() < dt * 6) { me.spot = cover(); if (me.spot) { me.hide = 1.1; note('cover'); } }
      if (spearOn) { const c = fk.smite.centre; go(you.feet.x - c.x, you.feet.z - c.z); }
      else if (me.hide > 0 && me.spot) { me.hide -= dt; const gx = me.spot[0] - you.feet.x, gz = me.spot[1] - you.feet.z; if (Math.hypot(gx, gz) < 0.6) { move.x = move.y = 0; } else go(gx, gz); }
      else {
        if ((me.sideT -= dt) <= 0) { me.side = -me.side; me.sideT = 0.9 + 1.2 * R(); }
        move.x = me.side; move.y = d > 18 ? 0.9 : d < 10 ? -0.8 : 0.15 * (R() - 0.5);
      }
      // dashing: whenever a charge is there and the hands are not drawing, sideways mostly, now and then up
      me.dashT -= dt;
      const drawing = me.act === 'cleave' || me.act === 'combo' || me.act === 'con' || me.act === 'spear' || me.act === 'chains';
      if (me.dashT <= 0 && you.dashes > 0 && you.dash <= 0 && !drawing && !you.casting && me.hide <= 0) {
        jump = R() < 0.2; D.press('dash'); me.dashT = 0.4 + 0.5 * R(); note('dash');
        if (R() < 0.35) me.side = -me.side;
      } else if (you.dash <= 0) jump = false;
      // the hands
      if (me.act) {
        me.t -= dt; me.i++;
        if (me.act === 'ver') { aim(0.2, (R() - 0.5) * 0.02, (R() - 0.5) * 0.015); if (me.t <= 0) { D.press('ver', false); me.act = null; } }
        else if (me.act === 'chains') { aim(0.05, 0, 0, 16); if (me.i === 3) D.press('chains', false); if (foe.bound) { start('combo', 0); note('combo'); } else if (me.t <= 0) me.act = null; }
        else if (me.act === 'combo' || me.act === 'cleave') {
          // a hard, quick cut: laid down above him to one side, dragged through him and down, let go
          aim(0.05, 0, 0, 16);
          if (me.i === 1) { if (you.wait.cleave > 0) { me.act = me.act === 'combo' ? 'spear' : null; me.t = 0.3; me.i = 0; if (me.act) D.press('spear', true); return; } D.press('take1'); }
          else if (me.i === 2) { const [ax, ay] = ang(foe.chest), { half, wide } = view(); me.dir = R() < 0.5 ? 1 : -1; D.kit.you.cleave.place((ax - 0.17 * me.dir) / (wide * 0.86), -(ay - 0.11) / (half * 0.8)); D.press('cleave', true); }
          else if (me.i <= 8) D.steer(0.057 * me.dir, 0.036);
          else if (me.i === 9) { D.press('cleave', false); note('cut'); }
          else if (me.i >= 11) { if (me.act === 'combo' && you.wait.spear <= 0) { start('spear', 0.3); D.press('spear', true); note('combo spear'); } else me.act = null; }
        }
        else if (me.act === 'spear') { aim(0.15, 0, 0, 16); if (you.casting !== 'spear') { me.t += dt; if (me.i > 90) { D.press('spear', false); me.act = null; } } else if (me.t <= 0) { D.press('spear', false); me.act = null; note('spear thrown'); } }
        else if (me.act === 'con') {
          // its circles written round him, the look following him
          aim(0.2, 0, 0, 12);
          const [ax, ay] = ang(foe.chest);
          D.kit.you.con.brushTo(ax + Math.cos(me.i * 0.42) * 0.07, ay + Math.sin(me.i * 0.42) * 0.055);
          if (me.t <= 0) { D.press('con', false); me.act = null; note('con fire'); }
        }
        return;
      }
      aim(0.25);
      if (!free() || you.ward >= 0) return;
      const w = you.wait, comboReady = w.cleave <= 0.3 && w.spear <= 0.6;
      if (w.chains <= 0 && comboReady && D.kit.chainsWould?.() && !foe.bound) { D.press('chains', true); start('chains', 0.7); note('chains'); return; }
      if (w.con <= 0 && d > 7) { D.press('con', true); start('con', 0.9 + 0.4 * R()); note('con'); return; }
      // the Cleave and the Spear on their own only while the Chains are far from back
      if (w.chains > 5 && w.cleave <= 0 && d < 20) { start('cleave', 0); return; }
      if (w.chains > 6 && w.spear <= 0 && d < 28) { D.press('spear', true); start('spear', 0.45 + 0.3 * R()); note('spear'); return; }
      D.press('ver', true); start('ver', 0.4 + 0.5 * R());
    };
  }, [seed, Number(flag('right', 1))]);
  // into the first round's fight
  let pre = 0;
  for (let i = 0; i < 600 && !(await p.evaluate(() => window.lab.duel.game.phase === 'fight')); i++) { await p.evaluate(() => window.lab.stepSound(1 / 60)); pre++; }
  const from = Number(flag('from', 0));
  let n = 0, done = null;
  for (let f = 0; f < Math.round(seconds * 60); f++) {
    if (args.includes('--probe')) {
      // which way the walk's right is: walked east a second, does he go east?
      const r = await p.evaluate(async () => { const L = window.lab, D = L.duel, x0 = D.you.feet.x, z0 = D.you.feet.z; L.walker.yaw = 0.7; D.mind.asleep = true; for (let i = 0; i < 60; i++) { window.go(1, 0); await L.stepSound(1 / 60); } return [D.you.feet.x - x0, D.you.feet.z - z0]; });
      console.log('probe east', r.map((v) => v.toFixed(2)).join(', ')); break;
    }
    const evs = await p.evaluate(async () => { window.bot(1 / 60); await window.lab.stepSound(1 / 60); return window.evs.splice(0); });
    if (evs.length) log.push({ t: +(f / 60).toFixed(3), e: evs });
    if (f % 2 === 0 && f / 60 >= from) await p.screenshot({ path: resolve(frames, `f${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
    // (the match over: three seconds more of it, then the end)
    if (f % 30 === 0 && (await p.evaluate(() => window.lab.duel.game.phase === 'done'))) { done ??= f; if (f - done >= 180) break; }
    if (f % 600 === 0) console.log(`${(f / 60).toFixed(0)} s`, await p.evaluate(() => { const D = window.lab.duel; return JSON.stringify({ phase: D.game.phase, round: D.game.round, won: D.game.won, you: Math.round(D.you.hp), foe: Math.round(D.foe.hp) }); }));
  }
  const { wav, peak } = await p.evaluate(() => window.lab.sound.finish());
  const wavFile = resolve(out, `${name}.wav`);
  writeFileSync(wavFile, Buffer.from(wav, 'base64'));
  console.log(`sound peak ${peak.toFixed(3)}`);
  const v = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart'];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', resolve(frames, 'f%05d.jpg'), ...v, '-an', resolve(out, `${name}.mp4`)]);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', resolve(frames, 'f%05d.jpg'), '-ss', String(pre / 60 + from), '-i', wavFile, ...v, '-af', 'volume=0.75,alimiter=limit=0.9:level=false', '-c:a', 'aac', '-b:a', '256k', '-shortest', resolve(out, `${name}-sound.mp4`)]);
  writeFileSync(resolve(out, `${name}.json`), JSON.stringify({ from, log }));
  console.log(`wrote shots/reel/${name}.mp4, -sound.mp4 and .json`);
} finally {
  await browser.close();
}
if (problems.length) console.log('problems:\n' + [...new Set(problems)].slice(0, 6).join('\n'));
