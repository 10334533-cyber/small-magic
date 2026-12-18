// The clips the profile's Spells tab plays (loadout-pick.js): each spell a duel may hold, cast at the rival in
// Practise, a few seconds of it seen as whoever casts it sees it (over his shoulder), with the duel's own marks on
// (what each hit takes over him, the count by the crosshair, the life bars), as public/duel-spells/<spell>.mp4 (silent, 800 wide,
// looping). Filmed with the clock stepped by hand (?capture), so every frame is there however slow the machine.
//   node tools/duel-spell-clips.mjs [spear chains ...] [http://localhost:5550/]
// Against a server of dist/ (npm run serve, or `pch dev <game> dist`). Headless and muted; needs ffmpeg.
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';

guard(chromium);
const url = process.argv.find((a) => a.startsWith('http')) ?? 'http://localhost:5550/';
const ALL = ['spear', 'chains', 'cleave', 'con', 'gaze', 'shield', 'earth', 'ward', 'singularity', 'blue', 'fire', 'blast', 'frost', 'wall'];
const asked = process.argv.slice(2).filter((a) => ALL.includes(a)), which = asked.length ? asked : ALL;
const out = 'public/duel-spells';
mkdirSync(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * How each is cast, as steps the film takes: [what, ...]. 'f n': n frames go by (a frame is 1/30 s); 'down'/'up':
 * the spell's key; 'steer dx dy n': a drawn spell's line moved so much a frame for n frames; 'foe': the rival wakes
 * and fights (for what stops or sends back). `far`: how far off the rival stands; `wide`: the eye further out.
 */
const PLAN = {
  spear: { far: 14, steps: ['f 12', 'down', 'f 40', 'up', 'f 75'] },
  chains: { far: 9, steps: ['f 15', 'down', 'f 2', 'up', 'f 95'] },
  cleave: { far: 9, steps: ['f 12', 'down', 'steer -0.14 0 1', 'f 8', 'steer 0.01 0 34', 'f 6', 'up', 'f 60'] },
  con: { far: 11, steps: ['f 12', 'down', 'circles 36', 'up', 'f 70'] },
  gaze: { far: 11, wide: true, steps: ['f 10', 'down', 'f 85', 'up', 'f 25'] },
  shield: { far: 9, foe: true, fires: true, steps: ['f 20', 'down', 'f 75', 'up', 'f 50'] },
  earth: { far: 12, wide: true, steps: ['f 10', 'down', 'sweep 30', 'up', 'f 95'] },
  ward: { far: 9, foe: true, fires: true, steps: ['f 10', 'ward 130'] },
  singularity: { far: 10, wide: true, steps: ['f 10', 'down', 'f 6', 'tilt -0.014 22', 'f 52', 'up', 'f 45'] },
  blue: { far: 11, wide: true, steps: ['f 10', 'down', 'f 95', 'up', 'f 60'] },
  fire: { far: 10, steps: ['f 10', 'down', 'f 32', 'up', 'f 60'] },
  blast: { far: 10, steps: ['f 10', 'down', 'f 2', 'up', 'f 80'] },
  frost: { far: 8, steps: ['f 10', 'down', 'f 66', 'up', 'f 25'] },
  wall: { far: 11, foe: true, steps: ['f 10', 'down', 'f 2', 'up', 'f 110'] },
};

const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu'] });
const errors = [];
try {
  for (const k of which) {
    const plan = PLAN[k], dir = `shots/clip-${k}`;
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir, { recursive: true });
    const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
    p.on('pageerror', (e) => errors.push(`${k}: ${e.message.slice(0, 200)}`));
    await p.goto(`${url}?test=1&capture&nopad&nosound&bignum`);
    await p.waitForFunction(() => window.lab?.ready, null, { timeout: 180000 });
    await p.evaluate(() => { for (const id of ['hint', 'book-tip', 'reset-tip', 'fps']) { const h = document.getElementById(id); if (h) h.style.display = 'none'; } });
    for (let i = 0; i < 400 && !(await p.evaluate(() => window.lab.duel?.game.phase === 'fight')); i++) await p.evaluate(() => window.lab.step(1 / 60, 6));
    await p.evaluate(({ k, plan }) => {
      const L = window.lab, D = L.duel;
      // (the spell on a key of its own, the rest as made)
      const made = ['spear', 'chains', 'cleave', 'con', 'ward'], slot = made.indexOf(k);
      const l = [...made]; if (slot < 0) l[0] = k;
      D.loadout = l;
      D.mind.asleep = !plan.foe; D.mind.calm = false; window.fires = Boolean(plan.fires);
      L.setInput(() => ({ move: { x: 0, y: 0 }, walk: false, sprint: false, strafe: false, jump: false, jumpHeld: false, look: { x: 0, y: 0 }, zoom: 0, device: 'keyboard', cast: null, spell: 0, pause: false, any: false }));
      // (the rival set down `far` m before you, on open ground, and both made whole)
      const y = D.you.feet, a = L.walker.yaw;
      D.foe.feet.x = y.x + Math.sin(a) * plan.far; D.foe.feet.z = y.z + Math.cos(a) * plan.far;
      // (both whole, at the life a wizard begins a round with: the Arena's)
      window.full = D.you.hp; D.foe.hp = window.full;
      window.face = () => { const c = L.camera.position, f = D.foe.feet, d = Math.hypot(f.x - c.x, f.z - c.z); L.walker.yaw = Math.atan2(f.x - c.x, f.z - c.z); L.walker.pitch = Math.atan2(c.y - (f.y + 1.1), d); };
      // (the eye: behind him and to his right, both wizards in the picture; further out for the big ones)
      window.eye = (wide) => { const f = D.you.feet, o = D.foe.feet, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, back = wide ? 6 : 3.2, side = wide ? 6.5 : 4.2, up = wide ? 4 : 2;
        L.view([f.x - ux * back - uz * side, f.y + up, f.z - uz * back + ux * side], [f.x + ux * d * 0.62, f.y + (wide ? 1.4 : 0.6), f.z + uz * d * 0.62]); };
      for (let i = 0; i < 10; i++) { window.face(); L.step(1 / 60, 2); }
      for (const w of [D.you]) for (const key of Object.keys(w.wait)) w.wait[key] = 0;
    }, { k, plan });
    let n = 0;
    const frame = async (fn = null, arg = null) => {
      await p.evaluate(({ wide, fn, arg, k }) => {
        const L = window.lab, D = L.duel;
        if (fn === 'steer') D.kit.you[k].steer(arg[0], arg[1]);
        if (fn === 'circle') D.kit.you.con.steer(Math.cos(arg * 0.5) * 0.09, Math.sin(arg * 0.5) * 0.07);
        if (fn === 'tilt') { window.tilt = (window.tilt ?? 0) + arg; }
        if (fn !== 'steer' && fn !== 'circle' && !D.you.casting?.match?.(/cleave|con/)) { window.face(); L.walker.pitch += window.tilt ?? 0; }
        if (fn === 'sweep') { L.walker.yaw += Math.sin(arg * 0.25) * 0.02; L.walker.pitch += 0.002; }
        D.you.hp = Math.max(D.you.hp, 40); D.foe.hp = Math.max(D.foe.hp, 40);
        // (for what stops or sends back: the rival keeps Vermilion coming)
        if (window.fires) { D.mind.verFor = Math.max(D.mind.verFor, 0.5); D.mind.ver = 9; }
        L.view(null); L.step(1 / 60, 2);
      }, { wide: Boolean(plan.wide), fn, arg, k });
      await p.screenshot({ path: `${dir}/${String(n++).padStart(4, '0')}.jpg`, quality: 90 });
    };
    const press = (down) => p.evaluate(({ k, down }) => window.lab.duel.press(k, down), { k, down });
    for (const s of plan.steps) {
      const [what, a1, a2, a3] = s.split(' ');
      if (what === 'f') for (let i = 0; i < Number(a1); i++) await frame();
      else if (what === 'down') await press(true);
      else if (what === 'up') await press(false);
      else if (what === 'steer') for (let i = 0; i < Number(a3); i++) await frame('steer', [Number(a1), Number(a2)]);
      else if (what === 'circles') for (let i = 0; i < Number(a1); i++) await frame('circle', i);
      else if (what === 'tilt') for (let i = 0; i < Number(a2); i++) await frame('tilt', Number(a1));
      else if (what === 'sweep') for (let i = 0; i < Number(a1); i++) await frame('sweep', i);
      else if (what === 'ward') {
        // (raised and let go, again and again, as what he throws comes in)
        for (let i = 0; i < Number(a1); i++) { if (i % 26 === 0) await press(true); if (i % 26 === 14) await press(false); await frame(); }
      }
    }
    const dealt = await p.evaluate(() => Object.entries(window.lab.duel.dealt).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
    await p.close();
    const file = `${out}/${k === 'con' ? 'constellation' : k}.mp4`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', `${dir}/%04d.jpg`, '-vf', 'crop=iw*0.9:ih*0.9:iw*0.05:0,scale=800:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '30', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', file]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${dir}/${String(Math.floor(n * 0.55)).padStart(4, '0')}.jpg`, '-vf', 'scale=640:-2', `shots/clip-${k}.jpg`]);
    console.log(`${k}: ${n} frames, ${Math.round(statSync(file).size / 1024)} KB, dealt: ${dealt || 'nothing'}`);
    rmSync(dir, { recursive: true, force: true });
  }
} finally { await b.close(); }
console.log(errors.length ? `errors: ${errors.slice(0, 6).join(' | ')}` : 'no errors');
