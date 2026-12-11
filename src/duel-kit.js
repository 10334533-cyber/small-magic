// What a duel took from the meadow: the Cleave, the Constellation, Zeus's Spear and the Gaze (cleave.js,
// constellation.js, smite.js, gaze.js), each as it is seen there, and fought by the duel's own rules (duel.js).
//
// Each wizard has a copy of all four. This page's own are cast by its keys (or, for the game's rival, by his mind);
// the other player's are driven by what their page says (`told`), so that what they cast is seen here as it is there.
// As with everything in a duel, whoever a spell reaches is the one who says what it did: so the Spear's sky, the
// Gaze's beats, a cut and a shot are judged on the page of whoever stands under, in, or before them (`blow`).
//
//   the Cleave         held (1): the view is held and the look draws a line across it; let go, the sheet through the
//                      eye and the line is cut, and whoever stands in it is struck
//   the Constellation  held (2): the look writes circles in the air; let go, each looses a shot that turns after
//                      whoever was looked at
//   Zeus's Spear       the left button held past a tap: it grows; let go, it is thrown where it is aimed and plants itself, and a moment later
//                      the sky comes down it: whoever is near the spear then is struck, by how long it was held
//   the Gaze           held (E): eyes open over a place, and whoever stands under them is struck as they open and at
//                      each beat after, and goes slowly; let go, or after so long, they shut
//   Vermilion          Q, pressed or held: small red lights loosed one after another, eleven, then a wait; each
//                      turns after whoever it was loosed at, if the look was near them, and bursts where it strikes
// A ward up at the moment stops any of them.
import * as THREE from 'three';
import { createCleave } from './cleave.js';
import { createConstellation } from './constellation.js';
import { createGaze } from './gaze.js';
import { createSmite } from './smite.js';
import { createVermilion } from './vermilion.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const R = Math.random, rnd = (a = 1) => (R() - 0.5) * 2 * a, between = (a, b) => a + (b - a) * R();
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
/** The four, as a wizard's `casting` names them, in the order their sockets are shown (duel-hud.js). */
export const KIT = ['cleave', 'con', 'spear', 'gaze', 'ver'];
/** The rules of the four (duel.js RULES): each a wait after it, and what it takes. */
export const KIT_RULES = {
  // the Cleave: drawn for `least` at the least (and in the air, he hangs while it is drawn, for `hang` at the most); its instant `pace` times as fast as the meadow's; what it takes; how
  // thick its sheet is to a body (m either side); how far it reaches; how hard it throws
  cleave: { least: 0.5, pace: 2.5, damage: 24, thick: 0.3, reach: 32, throw: 6, every: 4, hang: 1.5 },
  // the arena's stones (being tried): the Cleave cuts them and the Spear's blow breaks them, within `spear` (m) of
  // it; what comes away blocks no one, and sinks into the ground `after` seconds later (ruin.js `sinkFallen`). They
  // are whole again each round.
  stones: { breaks: true, spear: 6, after: 3 },
  // the Constellation: what each shot takes, and the most a volley can take (a long one is no longer a kill); how
  // near a shot must pass; how long the rival writes his
  con: { shot: 1.5, most: 18, near: 0.95, draws: [0.8, 1.4], every: 7 },
  // Zeus's Spear: thrown into someone (planted within `stick` m of them) it takes `into` as it goes in; the sky then
  // takes `strike` at its foot and less to `edge` over `wide`, by how long it was held; of whoever threw it, `self`;
  // thrown no further than `reach`
  // (planted within `stick` of him, it is in him: the sky's answer follows him wherever he goes, and finds him)
  spear: { stick: 2, into: [8, 14], strike: [20, 34], wide: [2.6, 5], edge: 0.4, self: 0.5, reach: 40, every: 8, leap: 9 },
  // the Gaze: what its opening takes, and each beat; how much slower whoever is under it goes at its full weight;
  // how long it can be held; never nearer its caster than `near`, nor further than `reach`
  // (under it at its full weight his dashes are shortened as much as his pace)
  gaze: { wake: 8, pulse: 9, slows: 0.6, last: 4, near: 10, reach: 30, every: 10 },
  // Vermilion: what each light takes, and the eleventh; how near one must pass to strike; how wide of them the look may be
  ver: { shot: 1, last: 4, near: 0.85, lock: 0.5 },
};

/**
 * `d`: the duel's own, that the four are fought by: { you, foe, both, game, rules, hurt(w, by, quiet, from, kind),
 * count(w, kind, what), THROWN, tell, hud, sparks(p, colour, n, speed), walls, net() (the other player, or null),
 * near(p1, q1, p2, q2), c1 (where near() found them nearest) }.
 */
export function createDuelKit({ air, world, fx, fire, scene, camera, sound, d, ruin = null }) {
  const { you, foe, both, game } = d, K = KIT_RULES, Rl = d.rules;
  // (the stones, if they break: the Cleave's cut whole; the Spear's blow no wider than K.stones.spear, and it is not stopped by them)
  const stones = K.stones.breaks ? ruin : null;
  const spearStones = stones && { blast: (p, r, f) => stones.blast(p, Math.min(r, K.stones.spear), f), ray: () => null };
  const heard = (what, o) => sound?.cue(what, o);
  const tmp = V(), tmp2 = V(), look = V(), low = V(), high = V(), grip = V(), UP = V(0, 1, 0), lookM = new THREE.Matrix4();

  function kitOf(w) {
    const k = {
      cleave: createCleave({ air, world, ruin: stones, fx, scene, camera, heard }),
      con: createConstellation({ scene, camera, world, ruin: null, fx, heard, tint: w === foe ? [1, 0.55, 0.9] : [1, 1, 1], brushDot: w === you }),
      smite: createSmite({ air, world, fx, fire, ruin: spearStones, scene, heard: (what, o) => { heard(what, o); spearSaid(o, w); } }),
      gaze: createGaze({ air, world, fx, fire, ruin: null, scene, heard: (what, o) => { heard(what, o); gazeSaid(o, w); } }),
      ver: createVermilion({ air, world, fx, ruin: null, scene, heard }),
      // (where his eye is, and which way it looks: the Constellation is written before it)
      frame: { eye: V(), quat: new THREE.Quaternion() },
      plan: null,
    };
    k.gaze.last = K.gaze.last;
    k.cleave.fight = { least: K.cleave.least, pace: K.cleave.pace };
    k.cleave.onCut = (c) => cutBy(c, w);
    k.con.target = () => targetOf(w);
    k.con.passed = (a, b, great, s) => shot(w, a, b, s);
    k.con.block = (a, b) => wardIn(w.against, a, b);

    k.ver.spare = true;

    k.ver.target = () => verTarget(w);

    k.ver.hits = (a, b) => { const v = w.against; if (v.dead) return null; return wardIn(v, a, b) ?? (nearBody(a, b, v) < K.ver.near ? V().copy(v.chest) : null); };

    k.ver.impact = (p, on, s) => { if (on) blow(w.against, s?.last ? K.ver.last : K.ver.shot, w, 'vermilion'); };

    return k;
  }

  // ---- what each does to whoever it reaches ----
  /** A blow from one of the four, on whoever of this page's own it reached: stopped by a ward up, else taken. */
  function blow(v, by, from, kind) {
    if (v.dead || v.remote || game.phase !== 'fight' || by <= 0) return;
    if (v.ward >= 0) {
      d.sparks(v.chest, [0.7, 0.9, 1], 18, 4); d.tell('blocked');
      if (from === you && v === foe) d.hud.word('Warded', v.chest);
      if (v === you && from === foe) d.net()?.send({ k: 'w' });
      return;
    }
    d.hurt(v, by, false, from, kind);
  }
  /** How near the stretch from a to b comes to a body standing at feet. */
  function nearBody(a, b, w) {
    low.set(w.feet.x, w.feet.y + Rl.body.low, w.feet.z); high.set(w.feet.x, w.feet.y + Rl.body.high, w.feet.z);
    return d.near(a, b, low, high);
  }
  /** A ward of his, up, in the way from a to b: where it stops them. */
  function wardIn(v, a, b) {
    if (v.dead || v.ward < 0 || nearBody(a, b, v) > 1.4) return null;
    return V().copy(d.c1).addScaledVector(tmp.subVectors(b, a).normalize(), -0.7);
  }
  // (the Spear: planted in someone it takes as it goes in; the sky's answer, from whoever is near its foot)
  function spearSaid(o, w) {
    if (!o || (o.what !== 'plant' && o.what !== 'strike')) return;
    const S = K.spear, k = clamp((o.might - 0.2) / 0.8, 0, 1), p = o.p;
    game.heard.push(`${w.who} spear ${o.what}`);
    if (o.what === 'plant') {
      for (const v of both) if (v !== w && Math.hypot(v.feet.x - p.x, v.feet.z - p.z) < S.stick && Math.abs(v.feet.y - p.y) < 2.5) {
        blow(v, lerp(S.into[0], S.into[1], k), w, 'spear');
        // (it is in him now: where it stands goes where he goes)
        const at = V().subVectors(p, v.feet);
        o.stick?.({ part: 'body', at: (out) => out.copy(v.feet).add(at), keep() {}, way: (out) => out, ray: () => null });
        game.heard.push(`${w.who} spear in ${v.who}`);
      }
      return;
    }
    const wide = lerp(S.wide[0], S.wide[1], k), most = lerp(S.strike[0], S.strike[1], k);
    for (const v of both) {
      const dd = Math.hypot(v.feet.x - p.x, v.feet.z - p.z);
      if (dd > wide) continue;
      blow(v, most * lerp(1, S.edge, dd / wide) * (v === w ? S.self : 1), w, 'spear');
    }
    // (a wall standing at its foot is knocked down)
    for (const wl of d.walls.list) if (wl.on && wl.state === 'up' && Math.hypot(wl.x - p.x, wl.z - p.z) < wide) d.batter(wl, V(wl.x, wl.base + 1, wl.z), 999, 1);
    const far = tmp.copy(p).distanceTo(camera.position);
    game.shake = Math.max(game.shake, 1.0 * (1 - THREE.MathUtils.smoothstep(far, 6, 40)));
  }
  // (the Gaze: as it opens and at each beat, whoever stands under it)
  function gazeSaid(o, w) {
    if (!o || (o.what !== 'wake' && o.what !== 'pulse')) return;
    const g = w.kit.gaze, v = w.against;
    if (Math.hypot(v.feet.x - o.p.x, v.feet.z - o.p.z) > g.foot) return;
    blow(v, o.what === 'wake' ? K.gaze.wake : K.gaze.pulse, w, 'gaze');
  }
  /** How much of his pace someone has under the other's Gaze (1: all of it). */
  function slowOf(v) {
    const g = v.against.kit.gaze;
    if (g.phase !== 'open' || g.foot <= 1 || v.dead || Math.hypot(v.feet.x - g.ground.x, v.feet.z - g.ground.z) > g.foot) return 1;
    return 1 - K.gaze.slows * Math.min(1, g.strength * 1.15);
  }
  // (the Cleave: whether a cut passes through someone, and what it does to him)
  const cp = V(), cd = V();
  function crosses(c, feet) {
    const span = c.e1.angleTo(c.e2);
    for (let k = 0; k <= 8; k++) {
      cp.set(feet.x, feet.y + lerp(Rl.body.low, Rl.body.high, k / 8), feet.z).sub(c.eye);
      const off = cp.dot(c.n);
      if (Math.abs(off) > K.cleave.thick + 0.11 || cp.length() > Math.min(c.reach, K.cleave.reach)) continue;
      cd.copy(cp).addScaledVector(c.n, -off).normalize();
      if (cd.angleTo(c.e1) + cd.angleTo(c.e2) < span + 0.1) return true;
    }
    return false;
  }
  function cutBy(c, w) {
    const v = w.against;
    d.count(w, 'cleave', d.THROWN);
    game.heard.push(`${w.who} cleave`);
    if (w === you && d.net()) d.net().send({ k: 'cut', eye: r3(c.eye), a: r3(c.e1), b: r3(tmp.copy(c.e1).multiplyScalar(Math.cos(c.theta)).addScaledVector(c.e2, Math.sin(c.theta))) });
    if (v.dead || v.remote || !crosses(c, v.feet)) return;
    // (a wall between: it takes the cut)
    if (d.walls.cross(c.eye, v.chest)) return;
    const was = v.hp;
    blow(v, K.cleave.damage, w, 'cleave');
    if (v.hp < was) {
      const away = tmp.subVectors(v.feet, c.eye).setY(0).normalize().multiplyScalar(K.cleave.throw);
      v.vel.x += away.x; v.vel.z += away.z;
      if (v === you) d.shove(away.x, away.z);
    }
  }
  // (the Constellation: what its shots go after, and a shot passing someone)
  function targetOf(w) {
    const v = w.against;
    if (v.dead) return null;
    if (w === you) { camera.getWorldDirection(look); return look.angleTo(tmp2.subVectors(v.chest, camera.position)) < 0.6 ? v.chest : null; }
    return v.chest;
  }
  // (Vermilion: whom its lights go after. Theirs: the rival, if the look is near him. The rival's: them. The other

  // player's, shown here: them, if their page said the light was loosed near enough to go after them)

  function verTarget(w) {

    const v = w.against;

    if (v.dead) return null;

    if (w === you) { camera.getWorldDirection(look); return look.angleTo(tmp2.subVectors(v.chest, camera.position)) < K.ver.lock ? v.chest : null; }

    if (w.remote) return their.verLock ? v.chest : null;

    return v.chest;

  }

  function shot(w, a, b, s) {
    const v = w.against;
    if (s?.hit || v.dead || v.remote || nearBody(a, b, v) > K.con.near) return;
    if (s) s.hit = true;
    // (a volley takes no more than `most`: what has been taken is forgotten once a few seconds pass without a shot)
    const now = performance.now();
    if (!(now - (w.conAt ?? -1e9) < 3000)) w.conTaken = 0;
    w.conAt = now;
    if (w.conTaken >= K.con.most) return;
    const n = Math.min(K.con.shot, K.con.most - w.conTaken); w.conTaken += n;
    blow(v, n, w, 'constellation');
  }

  for (const w of both) { w.kit = kitOf(w); w.casting = null; for (const k of KIT) w.wait[k] = 0; }

  // ---- what is cast ----
  const frameOf = (w, at) => { const f = w.kit.frame; f.eye.set(w.feet.x, w.feet.y + 1.66, w.feet.z); f.quat.setFromRotationMatrix(lookM.lookAt(f.eye, at, UP)); return f; };
  /** Where the Gaze is opened: where it is aimed, no nearer than `near` and no further than `reach`. */
  function spotOf(w, at) {
    const G = K.gaze, p = V(at.x, 0, at.z);
    let dx = p.x - w.feet.x, dz = p.z - w.feet.z;
    const dd = Math.hypot(dx, dz);
    if (dd < 0.01) { dx = Math.sin(w.yaw); dz = Math.cos(w.yaw); } else { dx /= dd; dz /= dd; }
    const far = clamp(dd, G.near, G.reach);
    p.set(w.feet.x + dx * far, 0, w.feet.z + dz * far); p.y = Math.max(world.ground(p.x, p.z), world.water);
    return p;
  }
  /** Where the Spear is thrown: where it is aimed, no further than `reach`. */
  function placeOf(w, at) {
    const p = V().copy(at), dx = p.x - w.feet.x, dz = p.z - w.feet.z, dd = Math.hypot(dx, dz), S = K.spear;
    if (dd > S.reach) { p.x = w.feet.x + dx * S.reach / dd; p.z = w.feet.z + dz * S.reach / dd; p.y = world.ground(p.x, p.z); }
    return p;
  }
  /** Whether he has his hands free of the duel's own spells. */
  const free = (w) => w.hold < 0 && w.gather < 0 && w.frost < 0 && w.ward < 0;
  const send = (m) => d.net()?.send(m);

  /** What a wizard of this page's own does with the four, by what is asked of him (`wants.cleave` and the rest, held). */
  function decide(w, dt, fight) {
    const want = w.wants, k = w.kit, mine = w === you;
    // (put down by anything that ends it: the round over, or a dash)
    // Zeus's Spear
    const spearHeld = want.spear || w.boltSpear;
    if (w.casting === 'spear') {
      if (!fight || k.smite.phase !== 'charge') w.casting = null;
      else if (spearHeld) k.smite.hold(dt, placeOf(w, want.on));
      else {
        const at = placeOf(w, want.on);
        k.smite.release(at, w.tip, null); w.casting = null; w.wait.spear = K.spear.every; w.kick = 1.4;
        d.count(w, 'spear', d.THROWN);
        if (mine) send({ k: 'mr', at: r3(at) });
      }
    } else if (fight && spearHeld && !w.casting && w.wait.spear <= 0 && k.smite.free && free(w) && w.dash <= 0) {
      k.smite.begin(); w.casting = 'spear';
      if (mine) send({ k: 'mb' });
    }
    // the Gaze
    if (w.casting === 'gaze') {
      let done = !fight || !want.gaze || w.dash > 0;
      if (!done) { if (mine) { camera.getWorldDirection(look); k.gaze.aim(look); } done = k.gaze.hold(dt); }
      if (done) { k.gaze.release(); w.casting = null; w.wait.gaze = K.gaze.every; w.kick = 1.4; if (mine) send({ k: 'gx' }); }
    } else if (fight && want.gaze && !w.casting && w.wait.gaze <= 0 && !k.gaze.busy && free(w) && w.dash <= 0) {
      const at = spotOf(w, want.on), eye = mine ? camera.position : w.chest, dir = mine ? camera.getWorldDirection(look) : look.subVectors(at, w.chest).normalize();
      k.gaze.clear(); k.gaze.begin(at, eye, dir); w.casting = 'gaze';
      d.count(w, 'gaze', d.THROWN);
      if (mine) send({ k: 'gb', c: r3(at), e: r3(eye), d: r3(dir) });
    }
    // Vermilion: a light loosed whenever it is asked for and one is ready, from the tip of the staff

    if (fight && want.ver && !w.casting && w.ward < 0 && w.gather < 0 && w.hold < 0) {

      let dir;

      if (mine) dir = camera.getWorldDirection(look);

      else { const v = w.against, e = (1 - d.skill()) * 0.12; dir = look.subVectors(v.chest, w.tip).normalize(); dir.x += rnd(e); dir.y += rnd(e * 0.5); dir.z += rnd(e); dir.normalize(); }

      if (k.ver.shoot(tmp.copy(w.tip), dir)) { d.count(w, 'vermilion', d.THROWN); w.kick = Math.max(w.kick, 0.6); }

    }

    // the Cleave: theirs drawn across the view; the rival's along his plan (think)
    if (mine) {
      const c = k.cleave, down = fight && want.cleave && (w.casting === 'cleave' || (!w.casting && w.wait.cleave <= 0 && free(w)));
      camera.getWorldDirection(look);
      // (pressed: the brush taken out and drawing at once, from the middle of the view)
      // (a cut put away before is forgotten first: it leaves the brush waiting for its button to be let go, and the press
      // that begins this one would only take the brush out, and never draw, and let go put it away again, for good)
      if (down && c.phase === 'idle') { c.hold(false, camera.position, look); c.hold(true, camera.position, look); c.hold(false, camera.position, look); w.casting = 'cleave'; }
      if (w.casting === 'cleave') {
        if (!fight) c.cancel(); else c.hold(down, camera.position, look);
        // (let go with too little drawn: nothing comes of it, and the view is its own again)
        if (c.phase === 'aim' && !down) c.cancel();
        if (c.phase !== 'aim' && c.phase !== 'draw') { if (c.phase === 'strike' || c.phase === 'held') { w.wait.cleave = K.cleave.every; w.kick = 1.3; } w.casting = null; }
      }
    }
    // the Constellation: theirs written by the look; the rival's by his plan
    if (mine) {
      const z = k.con, was = z.phase, down = fight && want.con && (z.phase === 'draw' || (!w.casting && w.wait.con <= 0 && free(w) && z.phase === 'idle'));
      k.frame.eye.copy(camera.position); k.frame.quat.copy(camera.quaternion);
      if (down || z.phase === 'draw') z.hold(down, dt, k.frame, want.at);
      if (z.phase === 'draw') { w.casting = 'con'; if (was !== 'draw') send({ k: 'zb', m: r3(z.mark) }); }
      else if (w.casting === 'con') {
        w.casting = null;
        if (z.phase === 'fire') { w.wait.con = K.con.every; w.kick = 1.2; d.count(w, 'constellation', d.THROWN); send({ k: 'zf' }); } else send({ k: 'zd' });
      }
    } else plan(w, dt, fight);
  }

  /** The rival's Cleave and Constellation, as his mind has planned them: drawn for so long, then let go. */
  function plan(w, dt, fight) {
    const k = w.kit, p = k.plan;
    if (!p) return;
    if (!fight || w.dead) { k.plan = null; if (w.casting === 'cleave' || w.casting === 'con') w.casting = null; if (k.con.phase === 'draw') k.con.drop(); return; }
    p.t += dt;
    if (p.kind === 'cleave') {
      // (its line is seen being drawn, from one end toward the other, as theirs is: it can be seen coming)
      const u = Math.min(1, p.t / p.until); tmp.copy(p.p0).lerp(p.p1, u);
      if (R() < 50 * dt) d.sparks(tmp, [1, 0.6, 0.85], 2, 1.2, [0.035, 0.012]);
      if (R() < 25 * dt) { tmp2.copy(p.p0).lerp(p.p1, R() * u); fx.spawn({ kind: 3, x: tmp2.x, y: tmp2.y, z: tmp2.z, vx: rnd(0.2), vy: rnd(0.2), vz: rnd(0.2), life: 0.35, size: [0.09, 0.025], colour: [1, 0.75, 0.95] }); }
      if (p.t >= p.until) {
        const eye = V(w.feet.x, w.feet.y + 1.66, w.feet.z);
        k.cleave.strike(eye, V().subVectors(p.p0, eye), V().subVectors(p.p1, eye), { stops: false, after: false, pace: K.cleave.pace, hold: false, circle: false, shove: 5, reach: K.cleave.reach });
        k.plan = null; w.casting = null; w.wait.cleave = K.cleave.every * d.slack(); w.kick = 1.3;
      }
    } else if (p.kind === 'con') {
      const u = p.t / p.until, f = frameOf(w, w.against.chest);
      k.con.brushTo(Math.sin(u * Math.PI * 3) * 0.45, Math.cos(u * Math.PI * 2.3) * 0.28);
      k.con.hold(true, dt, f, w.against.chest);
      if (p.t >= p.until) {
        k.con.hold(false, 0, f, w.against.chest);
        k.plan = null; w.casting = null; w.wait.con = K.con.every * d.slack(); w.kick = 1.2; d.count(w, 'constellation', d.THROWN);
      }
    }
  }
  /** The rival begins a Cleave across them (as he sees them, a little ahead of where they go), or a Constellation. */
  function cut(w, lead, err) {
    const v = w.against, cx = v.feet.x + v.vel.x * lead + rnd(err), cz = v.feet.z + v.vel.z * lead + rnd(err), cy = v.feet.y + between(0.75, 1.35);
    const ax = cx - w.feet.x, az = cz - w.feet.z, l = Math.hypot(ax, az) || 1, rx = az / l, rz = -ax / l;
    const tilt = R() < 0.6 ? rnd(0.3) : rnd(1.1), L = 4.5, c = Math.cos(tilt) * L * (R() < 0.5 ? 1 : -1), up = Math.sin(tilt) * L;
    w.kit.plan = { kind: 'cleave', t: 0, until: K.cleave.least + between(0.05, 0.3), p0: V(cx + rx * c, cy + up, cz + rz * c), p1: V(cx - rx * c, cy - up, cz - rz * c) };
    w.casting = 'cleave'; game.heard.push(`${w.who} draws a cleave`);
  }
  function volley(w) { w.kit.plan = { kind: 'con', t: 0, until: between(K.con.draws[0], K.con.draws[1]) }; w.casting = 'con'; game.heard.push(`${w.who} draws a constellation`); }

  // ---- the other player's, as their page says ----
  const their = { gaze: null, cleave: null, verLock: false };
  function told(m) {
    const w = foe, k = w.kit;
    if (m.k === 'mb') { k.smite.begin(); w.casting = 'spear'; }
    else if (m.k === 'mr') { k.smite.release(V(...m.at), w.tip, null); w.casting = null; w.kick = 1.4; d.count(w, 'spear', d.THROWN); }
    else if (m.k === 'gb') { k.gaze.clear(); k.gaze.begin(V(...m.c), V(...m.e), V(...m.d)); w.casting = 'gaze'; d.count(w, 'gaze', d.THROWN); }
    else if (m.k === 'gx') { k.gaze.release(); w.casting = null; w.kick = 1.4; }
    else if (m.k === 'cut') { k.cleave.strike(V(...m.eye), V(...m.a), V(...m.b), { stops: false, after: false, pace: K.cleave.pace, hold: false, circle: false, shove: 5, reach: K.cleave.reach }); w.kick = 1.3; their.cleave = null; }
    else if (m.k === 'zb') { k.con.hold(true, 0, frameOf(w, you.chest), V(...m.m)); w.casting = 'con'; }
    else if (m.k === 'zw') k.con.writeAt(m.x, m.y);
    else if (m.k === 'zf') { k.con.hold(false, 0, frameOf(w, you.chest)); w.casting = null; w.kick = 1.2; d.count(w, 'constellation', d.THROWN); }
    else if (m.k === 'zd') { k.con.drop(); w.casting = null; }
    else if (m.k === 'vs') { their.verLock = m.lk === 1; k.ver.shoot(V(...m.p), V(...m.d), { last: m.l === 1, n: m.n }); w.kick = Math.max(w.kick, 0.6); d.count(w, 'vermilion', d.THROWN); }
    else return false;
    return true;
  }
  you.kit.ver.onShot = (from, v, lock, last, n, told) => { if (!told) send({ k: 'vs', p: r3(from), d: r3(v), l: last ? 1 : 0, n, lk: lock ? 1 : 0 }); };
  you.kit.con.wrote = (c, x, y) => send({ k: 'zw', x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 });

  return {
    you: you.kit, foe: foe.kit, slowOf, cut, volley, told,
    /** What this page's own wizard says of the four with how he is (duel.js `say`): which way his Gaze looks, and the line of his Cleave as it is drawn. */
    said() {
      const o = {};
      if (you.casting === 'gaze') { camera.getWorldDirection(look); o.gd = r3(look); }
      const c = you.kit.cleave;
      if (c.phase === 'draw') { const st = c.stroke; o.cl = [...r3(st.eye), ...r3(st.from), ...r3(st.to)]; }
      return o;
    },
    /** How the other player is, as they last said it: their Gaze turned, and their Cleave being drawn shown. */
    heard(m, dt) {
      const k = foe.kit;
      if (foe.casting === 'gaze' && k.gaze.phase === 'open') { if (m?.gd) k.gaze.aim(tmp.set(...m.gd)); k.gaze.hold(dt); }
      if (foe.casting === 'spear') k.smite.hold(dt, null);
      if (foe.casting === 'con' && k.con.phase === 'draw') k.con.hold(true, dt, frameOf(foe, you.chest));
      if (m?.cl) {
        // (the line of their Cleave as it is drawn, eight metres out from their eye)
        const e = tmp.set(m.cl[0], m.cl[1], m.cl[2]), a = V(m.cl[3], m.cl[4], m.cl[5]).normalize(), b = V(m.cl[6], m.cl[7], m.cl[8]).normalize();
        for (let q = 0; q < 3; q++) { if (R() > 50 * dt / 3) continue; const t = R(); tmp2.copy(a).lerp(b, t).normalize().multiplyScalar(8).add(e); d.sparks(tmp2, [1, 0.6, 0.85], 1, 1, [0.035, 0.012]); }
      }
    },
    /** Each wizard's own, from the duel's choosing: anything in hand. */
    decide,
    /** Whether Zeus's Spear can be taken up now (the left button held past a tap takes it up). */
    spearReady: (w) => !w.casting && w.wait.spear <= 0 && w.kit.smite.free && w.dash <= 0,
    /** Struck while casting one: it is lost (the Spear before it is thrown, the Gaze shut, the circles gone, the line put away). */
    broken(w) {
      const k = w.kit;
      if (w.casting === 'spear' && k.smite.phase === 'charge') k.smite.clear();
      else if (w.casting === 'gaze') k.gaze.release();
      else if (w.casting === 'con') k.con.drop();
      else if (w.casting === 'cleave') { if (w === you) k.cleave.cancel(); k.plan = null; }
      if (w.casting) { w.wait[w.casting] = Math.max(w.wait[w.casting], 1.5); w.casting = null; }
    },
    /** The mouse or stick, while the Cleave's line or the Constellation is drawn, moves the brush and not the view (returns true). */
    steer(dx, dy) { return Boolean(you.kit.cleave.steer(dx, dy) || you.kit.con.steer(dx, dy)); },
    /** Whether this page's own wizard is held still: drawing a Cleave. */
    get still() { return you.kit.cleave.locked; },
    /** All of it put away, for a round begun. */
    clear() {
      for (const w of both) { const k = w.kit; k.cleave.clear(); k.con.clear(); k.smite.clear(); k.gaze.clear(); k.ver.clear(); k.plan = null; w.boltSpear = false; w.casting = null; for (const key of KIT) w.wait[key] = 0; }
      their.gaze = their.cleave = null;
    },
    /** Each frame: who stands where, and the four run on. */
    update(dt) {
      for (const w of both) {
        const k = w.kit;
        // (the Spear is held where the staff is: in his hands, where his figure is seen, as in the sandbox)
        if (k.smite.busy) k.smite.who(w.feet, w.tip, w.figure?.body.visible ? w.figure.held.group.getWorldPosition(grip) : grip.set(w.tip.x, w.tip.y - 0.7, w.tip.z));
        if (k.gaze.busy) k.gaze.who(w.feet);
        k.smite.update(dt, dt); k.gaze.update(dt, dt, camera, true); k.cleave.update(dt); k.con.update(dt, dt); k.ver.update(dt, dt, camera.position);
      }
    },
    /** How hard the eye is shaken by them, and how much wider it is opened. */
    get shake() { return (you.kit.smite.shake + foe.kit.smite.shake * 0.5 + you.kit.gaze.shake + foe.kit.gaze.shake * 0.5 + you.kit.cleave.shake + foe.kit.cleave.shake * 0.5 + you.kit.con.shake + foe.kit.con.shake * 0.5 + you.kit.ver.shake + foe.kit.ver.shake * 0.5) * 0.5; },
    get fov() { return you.kit.smite.fov + you.kit.gaze.fov + you.kit.cleave.fov + you.kit.con.fov; },
  };
}
