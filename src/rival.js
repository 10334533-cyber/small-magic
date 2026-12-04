// The rival: another mage in the meadow, with the same staff and nearly the same spells, who fights whoever walks it.
//
// A figure in a crimson robe and a tall hat, a staff in its right hand with a crystal that takes the colour of the
// spell it is gathering. Its spells are theirs (spells.js), the drawn ones too: it writes Zoltraak's circles in an arc
// about itself and lets them go at them, or the great one; and when something of theirs comes at it, it may draw a
// ward of its own (magenta) in its way instead of getting out of it. It walks the meadow as they do (a Walker of its own: the ground, trunks, stones and what is
// built stop it), keeps its distance, circles, and casts: fire thrown in an arc, a gust, frost poured, an explosion
// gathered over them, a singularity, a tornado led at them, a Cleave across them, Hollow Purple, and now and then
// its own domain; and Sky Manipulation, as theirs: it takes them in the sky and throws them into what is built behind
// them (or up), strikes Thin Ice Breaker on them, and takes what they throw at it in the sky and sends it back. (Not the spell of time: that is the world's, and stops everyone.) It sees what is thrown at it and
// gets out of the way: a dash to the side, a jump, out of a dome, away from an explosion being gathered. And it fights
// from the air as much as on the ground: it dashes up, glides down slowly, and dashes up again, casting the while.
//
// What reaches it hurts it (life.js keeps count), and what reaches them hurts and throws them about.
// N sends it away, and calls it back.
//
// Its great spells are its own (blast, hole, twister, purple, domain: second ones, made for it), so that theirs and
// its can be in the air together; the Cleave's cut is shared (cleave.slice: it only cuts). Measures: the meadow's.
import * as THREE from 'three';
import { Walker } from './player.js';
import { createBlast } from './blast.js';
import { createHole } from './hole.js';
import { createTwister } from './twister.js';
import { createPurple } from './purple.js';
import { createDomain } from './domain.js';
import { createBarrier } from './barrier.js';
import { createEarth } from './earth.js';
import { makeMage } from './mage.js';
import { createGojo } from './gojo.js';
import { createZoltraak } from './zoltraak.js';
import { createSky } from './sky.js';
import { createDoom } from './doom.js';
import { createZenith } from './zenith.js';

/** Where it first stands; how near they must come for it to fight (m); the distances it likes to keep (m). */
const HOME = [24, 6], WAKE = 55, NEAR = 15, FAR = 30;
/** A dash: how fast (m/s), how long (s), how long before another. */
const DASH = 17, DASH_T = 0.24, DASH_WAIT = 0.75;
/** In the air: how hard a dash up throws it (m/s), how long it glides after (s), how slowly it comes down gliding (m/s), how many dashes up in a row, how long on the ground between. */
const LIFT = 10.5, GLIDE = 1.5, SINK = 1.4, CHAIN = 3, AIR_WAIT = [0.8, 2.2];
/** The spells it casts, the colour of its crystal for each, and how long after each before it casts again (s). */
const COLOURS = { skythrow: '#f0dca0', skycatch: '#f0dca0', ice: '#cfe8ff', red: '#ff3b2f', redshot: '#ff3b2f', blue: '#4f8dff', hollow: '#b46bff', earth: '#d9933f', grid: '#fff1c9', fire: '#ff7a1c', wind: '#dffff0', zoltraak: '#c9a8ff', great: '#f0dcff', singularity: '#a06bff', tornado: '#8fe0e4', cleave: '#ff3b3b', purple: '#b46bff', domain: '#ff2020', doom: '#e8262a', zenith: '#ffb42a' };
// (each is waited on for between 0.8 and 1.2 of this: Zoltraak's shots never under two seconds, the great ones never under twenty)
const WAIT = { skythrow: 9, skycatch: 7, ice: 12, red: 4.5, redshot: 3.5, blue: 9, hollow: 25, earth: 6, grid: 6.5, fire: 2.5, wind: 2.5, zoltraak: 2.5, great: 25, singularity: 9, tornado: 10, cleave: 4.5, purple: 25, domain: 40, doom: 28, zenith: 34 };
/** Its ward: how long it is drawn (s), and how long before another. */
const GUARD = 0.3, GUARD_WAIT = 2.6;

export function createRival({ air, world, fx, fire, ruin, scene, camera, walker, spells, cleave, barrier, grid, heard, figure = null }) {
  const rnd = fx.rnd, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const me = new Walker(world);
  me.feet.set(HOME[0], world.ground(HOME[0], HOME[1]), HOME[1]);

  // ---- the figure: a mage (mage.js) in a crimson robe, its eyes lit as its crystal is ----
  const dummyFig = new THREE.Group();
  {
    const m = (c) => new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(0.25) });
    const add = (g, mat, x, y, z) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.castShadow = true; dummyFig.add(o); return o; };
    add(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 8), m('#6b4a2c'), 0, 1.1, 0);
    add(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8).rotateZ(Math.PI / 2), m('#6b4a2c'), 0, 1.5, 0);
    add(new THREE.CylinderGeometry(0.3, 0.26, 0.85, 12), m('#c9a865'), 0, 1.25, 0);
    for (const y of [0.92, 1.58]) add(new THREE.TorusGeometry(0.29, 0.025, 6, 16).rotateX(Math.PI / 2), m('#8a6a3a'), 0, y, 0);
    add(new THREE.SphereGeometry(0.2, 12, 10), m('#cbb487'), 0, 1.9, 0);
    for (let k = 0; k < 3; k++) add(new THREE.CircleGeometry(0.22 - k * 0.07, 20), m(k % 2 ? '#f2ece0' : '#c8322a'), 0, 1.3, 0.305 + k * 0.002);
    add(new THREE.CylinderGeometry(0.35, 0.4, 0.06, 14), m('#6b4a2c'), 0, 0.03, 0);
    dummyFig.visible = false;
  }
  const { fig, body, arm, staff, crystal, crystalMat, eyeMat } = makeMage({ robe: '#6a1a26', dark: '#3a0e18', trim: '#d9b25a', hat: '#3a0e18', skin: '#2a1a18', eyes: [3, 0.6, 0.3], crystal: [2, 0.6, 0.3], wood: '#4a2a1a', glow: 0.35 });
  fig.add(dummyFig);
  // (training: null, or { mode: 'still' | 'move' | 'fight', spell: one of its own, or null, every: seconds between })
  let train = null, trainT = 0;
  // (the clash: while it gathers its Cleave the world goes slow, that they may meet it with theirs; if theirs is out
  // as it lets go, the two meet: sparks, steel on steel, and all about them cut)
  let cleaveMine = false, clashArmed = false, clashT = 9, domPend = 0;
  // (the first Shrine's Cleaves: each gathered a moment first, the world slow, that they may be met)
  const DOM_GATHER = 0.6;
  const CLASH_SLOW = 0.3, CLASH_GATHER = 0.6;
  let glassLineFn = null, slashesRef = null;
  // (their flying slashes it has seen coming, and met or let be: each once)
  const slashSeen = new WeakSet();
  // (the clash's cuts, made a few each frame rather than all at once)
  const cutsDue = [];
  function clash(at, away, c0, c1) {
    impactFn?.(at.clone(), 0.42, 0.4);
    shake = Math.max(shake, 2.6); clashT = 0;
    heard?.('clash', { p: at.clone() });
    // where the two sheets meet: space broken there as glass, all along the line of their meeting; and a light
    { const n1 = tmp.crossVectors(c0, c1).normalize(), n2 = cleave?.sheetN ?? V(0, 1, 0), along = V().crossVectors(n1, n2);
      if (along.lengthSq() < 0.05) along.crossVectors(n1, V(0, 1, 0)); along.normalize();
      glassLineFn?.(at.clone().addScaledVector(along, -6), at.clone().addScaledVector(along, 6), 12, 520); }
    for (let i = 0; i < 3; i++) fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: 0.35 + 0.2 * i, size: [3 + 3 * i, 14 + 8 * i], colour: [1.8, 1.5, 1.2], alpha: 1 - 0.25 * i });
    fx.spawn({ kind: 6, x: at.x, y: at.y, z: at.z, life: 0.25, size: [1.5, 9], colour: [1.6, 1.4, 1.2], alpha: 1 });
    // and all about them, cut: slashes every way out from where they met
    for (let i = 0; i < 16; i++) {
      const a = (i / 9) * 6.283 + Math.random() * 0.5, w = V(Math.cos(a), (Math.random() - 0.4) * 0.5, Math.sin(a)).normalize();
      const from = at.clone().addScaledVector(w, -2), side = tmp.crossVectors(w, V(0, 1, 0)).normalize().applyAxisAngle(w, Math.random() * Math.PI), h = Math.tan(0.25 + 0.2 * Math.random());
      { const s0 = w.clone().addScaledVector(side, -h).normalize(), s1 = w.clone().addScaledVector(side, h).normalize(), r = 22 + 14 * Math.random(), fr = from.clone(); cutsDue.push(() => cleave?.slice(fr, s0, s1, r, 'rival')); }
      { const g0 = at.clone().addScaledVector(w, 2), g1 = at.clone().addScaledVector(w, 14 + 10 * Math.random()); if (world.digs) cutsDue.push(() => { world.gash([[g0.x, g0.z], [g1.x, g1.z]], 0.5, 1.6 + Math.random(), { lip: 0.2, small: 2, later: true }); ruin?.heave?.((g0.x + g1.x) / 2, (g0.z + g1.z) / 2, 1.6, { sods: 4, clods: 10, power: 1.2 }); }); }
      // (seen as the domain's cuts are: long, thick, and with them the line of the cut across its sheet)
      domain.mark(from.clone().addScaledVector(w.clone().addScaledVector(side, -h).normalize(), 12), from.clone().addScaledVector(w.clone().addScaledVector(side, h).normalize(), 12), 1.8, 0.9);
      domain.mark(at.clone().addScaledVector(w, 1.5), at.clone().addScaledVector(w, 18 + 10 * Math.random()), 1.4, 0.8);
    }
    // the ground beneath the meeting broken open: a crater, its turf and earth thrown up
    { const gx = at.x, gz = at.z, g = world.ground(gx, gz); if (world.digs && at.y - g < 12 && g > world.water) cutsDue.unshift(() => { world.dig(gx, gz, 9, 4.2, { rays: 1.8 }); ruin?.heave?.(gx, gz, 9, { sods: 60, clods: 140, power: 2.4 }); }); }
    // (and the blow of it: what stands near is thrown down, far)
    cutsDue.unshift(() => { ruin?.blast?.(at.clone(), 26, 5.5); ruin?.blast?.(at.clone(), 12, 7); });
    // and the air all about cut, everywhere about the meeting, as in the Shrine: and what stands there cut with it
    for (let i = 0; i < 90; i++) { const c = at.clone().add(V((Math.random() - 0.5) * 30, (Math.random() - 0.3) * 10, (Math.random() - 0.5) * 30)), dd = V(Math.random() - 0.5, (Math.random() - 0.5) * 0.6, Math.random() - 0.5).normalize(), L = 2 + 6 * Math.random(); const ca = c.clone().addScaledVector(dd, -L / 2), cb = c.clone().addScaledVector(dd, L / 2); domain.mark(ca, cb, 0.6 + 0.6 * Math.random(), 0.45 + 0.5 * Math.random()); { const pw = 4 + 4 * Math.random(); cutsDue.push(() => ruin?.slash(ca, cb, 0.35, pw)); } }
    // it is thrown back off the meeting
    knock.set(0, 0, 0); thrown.copy(away).setY(0).normalize().multiplyScalar(14); thrownT = 0.6; stunT = 1; me.vel.y = Math.max(me.vel.y, 5); me.grounded = false;
  }
  // (held in Sky Manipulation's strand: drawn out along it, thinner across)
  let heldT = 0, heldS = 1;
  const heldAt = new THREE.Vector3(), heldDir = new THREE.Vector3(0, 1, 0), wantS = new THREE.Vector3(1, 1, 1), dl = new THREE.Vector3(), UPY = new THREE.Vector3(0, 1, 0);
  function stretched(realDt) {
    if (heldT > 0) {
      dl.copy(heldDir).applyAxisAngle(UPY, -fig.rotation.y);
      const s = heldS, n = 1 / Math.sqrt(s);
      wantS.set(n + (s - n) * Math.abs(dl.x), n + (s - n) * Math.abs(dl.y), n + (s - n) * Math.abs(dl.z));
    } else wantS.set(1, 1, 1);
    fig.scale.lerp(wantS, Math.min(1, realDt * 10));
  }
  scene.add(fig);

  // ---- its spells: its own great ones ----
  const blast = createBlast({ air, world, fx, fire, ruin, scene }), hole = createHole({ air, world, fx, fire, ruin, scene }), twister = createTwister({ air, world, fx, fire, ruin, scene });
  const purple = createPurple({ air, world, fx, ruin, scene, heard }), domain = createDomain({ air, world, fx, ruin, scene, camera, cleave, heard, strikes: false });
  // (and the drawn ones, its own, in its own colours: its ward and its Zoltraak, drawn from its eye, looking at them)
  const guard = createBarrier({ scene, camera, fx, heard, tint: [2.6, 0.5, 0.75], brushDot: false });
  const zolt = createZoltraak({ scene, camera, world, ruin, fx, heard, tint: [1.6, 0.55, 0.8], brushDot: false });
  const frame = { eye: new THREE.Vector3(), quat: new THREE.Quaternion() }, lookM = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0), zMark = new THREE.Vector3();
  let dummyOn = false, homeT = 0, stunT = 0, meleeT = -1, meleeN = 0, meleeCool = 0, calm = 0, impactFn = null, earthN = 0, hollowStep = 0, guardT = -1, guardCool = 0, domStrike = 0, glideT = 0, chain = 0, airWait = 1.5;
  const bolts = [], gusts = [];
  const tip = V(), eye = V(), chest0 = V(), target = V(), dir = V(), tmp = V(), tmp2 = V(), flat = V();
  // Its figure, when it is given one: the sorcerer whoever plays is (mage-figure.js), dyed red, posed from where it is
  // and what it does as theirs is from them. The figure it had stays under it unseen: where its staff's crystal is, is
  // still read off that one.
  if (figure) body.visible = false;
  let twinKick = 0;
  function twin(realDt) {
    if (!figure) return;
    const on = present && !dummyOn;
    figure.body.visible = on;
    if (!on) return;
    twinKick = Math.max(0, twinKick - realDt * 3); if (cast === null && castWas !== null) twinKick = 1; castWas = cast;
    figure.drive({ x: me.feet.x, y: me.feet.y, z: me.feet.z, yaw: me.yaw, vx: me.vel.x, vz: me.vel.z, grounded: me.grounded, circle: cast ? Math.min(1, raise) : 0, kick: twinKick, dash: dashT > 0 ? 1 : 0, colour: '#ff3a26', power: cast ? 1.6 : 0.8 });
    figure.update(realDt);
  }
  let castWas = null;
  let parried = false, blastWas = 'idle', holeWas = 'idle', present = true, awake = false, cast = null, castT = 0, wait = 1.5, strafe = 1, strafeT = 0, dashT = 0, dashWait = 0, jump = false, wardOn = 0, shake = 0, raise = 0;
  // With the one it called at its side it stands back and lets him do the work (`passive`, said by main.js while he
  // is out): it casts a third as often, and only its small things (no Doom, no sun, no domain, nothing of the great
  // ones, nothing that takes hold of them); it does not close with the staff; and it keeps further off.
  let passive = false;
  const LIGHT = new Set(['fire', 'wind', 'zoltraak', 'earth', 'grid', 'redshot', 'cleave']);
  const cool = Object.fromEntries(Object.keys(WAIT).map((k) => [k, k === 'domain' ? 20 : k === 'doom' ? 12 : k === 'zenith' ? 16 : 0]));
  // Its Doom and its Zenith (doom.js, zenith.js): its own of each, opened over them and thrown at them. What either
  // does to them is said in `update`; the page shows whichever of the two wizards' is out (main.js).
  const rdoom = createDoom({ air, world, fx, ruin, scene }), rzen = createZenith({ air, world, fx, ruin, scene, fire });
  let doomWas2 = 'idle', sunWas2 = false;
  const dash = V(), knock = V(), thrown = V();
  let knockT = 0, thrownT = 0, thrownDrag = 3;

  /** Where they are: their feet, and their chest. */
  const them = (out) => out.copy(walker.feet).setY(walker.feet.y + 1.2);
  /** Where it aims at them: where they are, unless something (Uro's domain, cloth.js) puts them somewhere else to its eye. */
  let skewFn = null;
  const aimThem = (out) => { them(out); return skewFn ? skewFn(out, frame.eye) : out; };
  /** They are struck from p: thrown back and up, harder the nearer, within r. */
  /** What it takes from them, and from itself, is told to whoever keeps count (life.js): fn(n, key, gap). */
  let hurtThem = null, hurtMe = null;
  function strike(p, r, power = 1, dmg = null, key = null) {
    them(tmp); const d = tmp.distanceTo(p);
    if (d > r) return false;
    // (a ward of theirs between: it takes the blow)
    if (barrier && barrier.between(p, tmp, Math.max(1, Math.round(2 * power))) >= 0) return false;
    const k = (1 - d / r) * power, dx = tmp.x - p.x, dz = tmp.z - p.z, l = Math.hypot(dx, dz) || 1;
    knock.set((dx / l) * 14 * k, 0, (dz / l) * 14 * k); knockT = 0.5;
    walker.vel.y = Math.max(walker.vel.y, 3 + 6 * k); walker.grounded = false;
    shake = Math.max(shake, 0.35 * k);
    heard?.('hitSoft');
    hurtThem?.(dmg ?? Math.round(6 + 20 * k), key, key ? 1 : 0);
    return true;
  }
  /** Something reaches it: struck, it is not harmed (yet). */
  // A ward of theirs between where a thing comes from and them takes it (barrier.js `between`: the cell cracks for it).
  // Every spell of this one's asks: the bolts, the gusts, the cuts and the blows did already; Red, Blue, what the sky
  // throws, its domain's cuts, its Doom and its sun's landing ask it here. Hollow Purple is not asked: what that
  // passes through is not there afterwards, cells and all.
  const shield = V(), shieldTo = V();
  const stopped = (fromP, much = 1) => Boolean(barrier) && barrier.between(shield.copy(fromP), them(shieldTo), much) >= 0;
  const unstopped = (key) => typeof key === 'string' && /purple|hollow/i.test(key);
  const warded = (n = 6, key = null, gap = 0.4) => { if (wardOn < 0.5) heard?.('hitSoft'); wardOn = 1; hurtMe?.(n, key, gap); };
  /** How near the line a to b comes to p. */
  /** A bolt of theirs turned aside: off the way it met a ward (n), sparks where it glanced; off the ward round it, put back out of it. */
  const deflect = (b, n, centre = null, r = 0) => {
    if (n.lengthSq() < 1e-6) n.copy(b.v).negate();
    n.normalize(); if (n.dot(b.v) > 0) n.negate();
    if (centre) b.p.copy(centre).addScaledVector(n.copy(b.p).sub(centre).normalize(), r), n.copy(b.p).sub(centre).normalize();
    b.v.reflect(n).multiplyScalar(0.8); b.p.addScaledVector(n, 0.1);
    for (let k = 0; k < 10; k++) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: n.x * 5 + rnd(4), vy: n.y * 5 + rnd(4), vz: n.z * 5 + rnd(4), life: 0.25 + 0.2 * Math.random(), size: [0.07, 0.015], colour: [1, 0.7, 0.3], grav: -6, drag: 2 });
    heard?.('blocked');
  };
  const near = (a, b, p) => { const ab = tmp2.copy(b).sub(a), t = THREE.MathUtils.clamp(V().copy(p).sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1); return { d: a.clone().addScaledVector(ab, t).distanceTo(p), at: a.clone().addScaledVector(ab, t) }; };
  // its Zoltraak's beams: their ward in the way stops them; passing by them, they are thrown; the great one breaks a ward
  zolt.block = (a, b) => { const i = barrier ? barrier.between(a, b, 1) : -1; return i >= 0 ? { at: barrier.where(i, V()), n: barrier.normal(i, V()) } : null; };
  zolt.passed = (a, b, great) => { const { d, at } = near(a, b, them(V())); if (d < (great ? 3.2 : 1.1)) strike(at, great ? 5 : 2.5, great ? 1.6 : 0.6, great ? 30 : 4, great ? 'great' : null); };
  zolt.pierce = (p, r) => barrier?.ball(p, r);
  zolt.target = () => them(V());
  // its earth magic: its pillars go after them, and a ward of theirs between takes the blow
  const stone = createEarth({ scene, world, ruin, fx, camera, heard });
  stone.rival = {
    get present() { return true; }, get feet() { return walker.feet; },
    knock(v) { knock.set(v.x, 0, v.z); knockT = 0.5; if (v.y > 0) { walker.vel.y = Math.max(walker.vel.y, v.y * 0.6); walker.grounded = false; } heard?.('hitSoft'); },
    warded(n, key, gap) { hurtThem?.(n, key, gap ?? 0); },
  };
  stone.block = (a, b) => (barrier ? barrier.between(a, b, 2) >= 0 : false);
  // (its domain's cuts come from every side: each from somewhere about them, so that a ward before them takes a share of them and a ward all round them takes them all)
  domain.victims = () => [{ p: them(V()), hurt: (n) => { const a = Math.random() * 6.283, c = them(V()); if (stopped(c.set(c.x + Math.cos(a) * 7, c.y + 1.5 * Math.random(), c.z + Math.sin(a) * 7), 1)) return; hurtThem?.(n, null, 0); } }];
  // its Red and Blue: thrown and dragged are they, and the two made one beside them hurt them most
  const gj = createGojo({ air, world, fx, ruin, scene, heard });
  gj.rival = {
    get present() { return true; }, get feet() { return walker.feet; },
    knock(v) { knock.set(v.x, 0, v.z); knockT = 0.6; if (v.y > 0) { walker.vel.y = Math.max(walker.vel.y, v.y * 0.7); walker.grounded = false; } heard?.('hitSoft'); },
    pull(v, dt) { walker.shove(v.x * dt, v.z * dt); },
    warded(n, key, gap) { if (!unstopped(key) && stopped(eye, n >= 20 ? 2 : 1)) return; hurtThem?.(n, key, gap ?? 0); },
  };
  gj.target = () => them(V());
  // its Sky Manipulation (sky.js, as theirs is): looked through an eye of its own, at its head; whom it takes and
  // throws is them, held in the strand and carried by it; what they throw it may take in the strand and send back
  const skyEye = new THREE.PerspectiveCamera(70, 16 / 9, 0.1, 3000);
  let impactRef = null, skyCatching = false;
  const rsky = createSky({ world, ruin, fx, camera: skyEye, heard, impact: { hit: (p, d, f) => impactRef?.(p, d, f) }, scene });
  let themHeldT = 0; const themHeldAt = V();
  rsky.rival = {
    get present() { return true; }, get feet() { return walker.feet; },
    knock(v) { knock.set(v.x, 0, v.z); knockT = 0.6; if (v.y > 0) { walker.vel.y = Math.max(walker.vel.y, v.y * 0.7); walker.grounded = false; } heard?.('hitSoft'); },
    hold(at) { if (!at) { themHeldT = 0; return; } themHeldT = 0.2; themHeldAt.copy(at); },
    pull(v, dt) { walker.shove(v.x * dt, v.z * dt); },
    warded(n, key, gap) { if (stopped(eye, n >= 20 ? 2 : 1)) return; hurtThem?.(n, key ?? 'sky', gap ?? 0); },
  };
  rsky.hand = (out) => out.copy(tip);
  rsky.bolts = () => [spells?.bolts ?? []];
  rsky.zolts = () => [spells?.zoltraak];
  rsky.purples = () => [spells?.purple];
  rsky.mine = { bolts, zolt };
  const skyLook = V(), skyFrom = V(), skyTo = V(), skyAim = V();
  /** The eye it takes the sky with: at its head, looking at p. */
  const eyeAt = (p) => { skyEye.position.copy(frame.eye); skyEye.lookAt(p); skyEye.updateMatrixWorld(); skyEye.updateProjectionMatrix(); };
  /** Where to throw them: the nearest thing built behind them (as it sees it), else up into the air over them. */
  function slamPoint(out) {
    const c = them(V()), away = V(c.x - me.feet.x, 0, c.z - me.feet.z).normalize();
    let best = null, bestD = 40;
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.28, d = away.clone().applyAxisAngle(V(0, 1, 0), a);
      const t = ruin?.ray?.(c, d, 40);
      if (t !== null && t !== undefined && t > 3 && t < bestD) { bestD = t; best = c.clone().addScaledVector(d, t); }
    }
    return best ? out.copy(best) : out.copy(c).addScaledVector(away, 12).setY(c.y + 16);
  }

  // ---- fire, wind and frost: its own, as theirs are made (spells.js) ----
  function throwFire(big) {
    aimThem(target).addScaledVector(walker.vel, 0.6);
    const sp = 34 - 10 * big, far = tmp.copy(target).sub(tip).length(), T = far / sp;
    bolts.push({ p: tip.clone(), v: tmp.copy(target).sub(tip).divideScalar(T).setY((target.y - tip.y) / T + 0.5 * 3.2 * T).clone(), life: 0, big });
    heard?.('fireThrow', { charge: big });
  }
  function burst(p, big) {
    const onWater = world.ground(p.x, p.z) < world.water, r = 1.5 + 2.3 * big;
    heard?.('fireBurst', { p, big, water: onWater });
    for (let i = 0, n = 60 + 120 * big; i < n; i++) { const a = Math.random() * 6.283, up = Math.random(), sp = (2 + 7 * Math.random()) * (1 + big); fx.spawn({ kind: 0, x: p.x, y: p.y + 0.2, z: p.z, vx: Math.cos(a) * sp * (1 - up * 0.6), vy: 1 + up * sp * 0.8, vz: Math.sin(a) * sp * (1 - up * 0.6), life: 0.35 + 0.5 * Math.random(), size: [0.5 + 0.6 * big, 1 + 1.3 * big], colour: [1, 1, 1], drag: 2.4 }); }
    for (let i = 0; i < 6 + 8 * big; i++) fx.spawn({ kind: 2, x: p.x + rnd(r * 0.5), y: p.y + 0.6 + Math.random(), z: p.z + rnd(r * 0.5), vx: rnd(1.2), vy: 1.8 + 1.8 * Math.random(), vz: rnd(1.2), life: 2.6 + 2 * Math.random(), size: [0.9 + big, 3.2 + 2.4 * big], colour: onWater ? [0.9, 0.93, 1] : [0.1, 0.1, 0.13], alpha: 0.5, wind: 1, drag: 0.5 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.8, z: p.z, life: 0.28, size: [2 + 2.5 * big, 5 + 7 * big], colour: [1, 0.86, 0.55], alpha: 0.7 });
    ruin?.blast(p, 1.7 + 2.1 * big, 1 + 0.9 * big);
    if (!onWater) fire.ignite(p.x, p.z, r, 0.6);
    strike(p, r + 1.5, 0.6 + 0.4 * big);
  }
  function throwWind() {
    flat.set(dir.x, 0, dir.z).normalize();
    gusts.push({ x: me.feet.x + flat.x * 1.5, z: me.feet.z + flat.z * 1.5, dx: flat.x, dz: flat.z, t: 0, life: 1.6, wide: 7, speed: 22, hit: false });
    heard?.('windThrow', { charge: 1 });
  }

  // ---- seeing what comes at it ----
  /** Is anything of theirs about to reach it? Says from which way (the way it is coming), or null; `run`: a place to get away from. */
  const run = V();
  let fleeing = false;
  function threat(out) {
    const c = chest0, look = 0.6;
    let runFrom = false;
    fleeing = false;
    for (const b of spells?.bolts ?? []) {
      for (let t = 0; t <= look; t += 0.05) { tmp.copy(b.p).addScaledVector(b.v, t); tmp.y -= 1.6 * t * t; if (tmp.distanceTo(c) < 2.4) return out.copy(b.v).normalize(); }
    }
    for (const g of spells?.gusts ?? []) { const ax = c.x - g.x, az = c.z - g.z, along = ax * g.dx + az * g.dz, side = Math.abs(ax * g.dz - az * g.dx); if (along > 0 && along < 14 && side < g.wide) return out.set(g.dx, 0, g.dz); }
    const p = spells?.purple;
    if (p && p.phase === 'fly') { const C = p.centre; tmp.copy(c).sub(C); if (tmp.length() < 28) { camera.getWorldDirection(tmp2); return out.copy(tmp2); } }
    if (p && p.phase === 'ready') { camera.getWorldDirection(tmp2); tmp.copy(c).sub(camera.position).normalize(); if (tmp.dot(tmp2) > 0.97) return out.copy(tmp2); }
    const z = spells?.zoltraak;
    if (z && (z.phase === 'fire' || z.phase === 'great')) { camera.getWorldDirection(tmp2); tmp.copy(c).sub(camera.position).normalize(); if (tmp.dot(tmp2) > 0.9) return out.copy(tmp2); }
    const cl = spells?.cleave;
    if (cl && cl.phase === 'strike') { camera.getWorldDirection(tmp2); return out.copy(tmp2).cross(V(0, 1, 0)).normalize(); }
    // places to be away from: an explosion gathered, a singularity, a tornado, their domain
    const B = spells?.blast, H = spells?.hole, Tw = spells?.twister, D = spells?.domain;
    if (B && B.charge > 0.25 && Math.hypot(B.centre.x - c.x, B.centre.z - c.z) < 15) { run.copy(B.centre); runFrom = true; }
    else if (H && H.open && Math.hypot(H.ground.x - c.x, H.ground.z - c.z) < 18) { run.copy(H.ground); runFrom = true; }
    else if (Tw && Tw.busy && Math.hypot(Tw.base.x - c.x, Tw.base.z - c.z) < 13) { run.copy(Tw.base); runFrom = true; }
    else if (D && (D.phase === 'rise' || D.phase === 'live') && Math.hypot(D.centre.x - c.x, D.centre.z - c.z) < D.radius + 2) { run.copy(D.centre); runFrom = true; }
    if (runFrom) { fleeing = true; return out.set(c.x - run.x, 0, c.z - run.z).normalize().negate(); }
    return null;
  }

  // ---- choosing what to cast ----
  function choose(d) {
    const can = (k) => cool[k] <= 0;
    const options = [];
    const add = (k, w) => { if (can(k) && (!passive || LIGHT.has(k))) options.push([k, w]); };
    add('cleave', d < 32 ? 2.2 : 0.5);
    if (grid && d < 70) add('grid', 1.2);
    add('zoltraak', d < 50 ? 5 : 3);
    if (d < 55) add('earth', d < 40 ? 2.6 : 1.5);
    if (d < 60) add('great', 1);
    if (d > 10) add('purple', 1.1);
    if (d < 22) add('domain', 1.5);
    // (Doom over them, not too far off; Zenith from a way off, where there is the time for it)
    if (d < 70) add('doom', 0.9);
    if (d > 16) add('zenith', 0.7);
    // Red and Blue: the cone near, the light far, Blue to drag them, and the two made one beside them
    if (d < 18) add('red', 2.4);
    if (d < 90) add('redshot', 1.6);
    if (d < 40) add('blue', 0.9);
    if (d > 8 && d < 55) add('hollow', 1.1);
    // Sky Manipulation: taking them and throwing them into what is built behind them (or up), near enough to reach;
    // Thin Ice Breaker on them, harder to get out of near what is built
    if (d > 5 && d < 26) add('skythrow', ruin?.touches?.(them(V()), 14) ? 3 : 1.8);
    if (d > 6 && d < 35) add('ice', 1.3);
    let total = options.reduce((a, o) => a + o[1], 0), r = Math.random() * total;
    for (const [k, w] of options) if ((r -= w) <= 0) return k;
    return null;
  }

  let sigils = null;
  function begin(k) {
    cast = k; castT = 0; crystalMat.color.set(COLOURS[k]).multiplyScalar(2.4);
    if (sigils) { const c = new THREE.Color(COLOURS[k]).multiplyScalar(2.6); sigils.add(tip.clone(), them(V()).sub(tip).normalize(), 0.75, [c.r, c.g, c.b], { life: 0.7, spin: 3 }); }
    if (k === 'explosion') {
      aimThem(target); target.addScaledVector(walker.vel, 1.5); target.y = Math.max(world.ground(target.x, target.z), world.water);
      blast.begin(target);
    } else if (k === 'doom') {
      them(target); if (!rdoom.begin(target)) cast = null;
    } else if (k === 'zenith') {
      if (rzen.busy) cast = null; else rzen.begin(me);
    } else if (k === 'singularity') {
      aimThem(target); flat.set(target.x - me.feet.x, 0, target.z - me.feet.z).normalize(); target.addScaledVector(flat, 4); target.y = Math.max(world.ground(target.x, target.z), world.water);
      hole.begin(target, eye);
    } else if (k === 'tornado') {
      aimThem(target); flat.set(target.x - me.feet.x, 0, target.z - me.feet.z).normalize(); target.addScaledVector(flat, -6); target.y = Math.max(world.ground(target.x, target.z), world.water);
      twister.begin(target);
    } else if (k === 'domain') {
      if (!domain.cast(Math.random() < 0.5 ? 'classic' : 'shrine', me.feet)) cast = null;
      else domStrike = 0.4;
    } else if (k === 'earth') {
      earthN = 0;
    } else if (k === 'hollow') {
      hollowStep = 0;
    } else if (k === 'zoltraak') {
      them(zMark).addScaledVector(walker.vel, 0.5);
    } else if (k === 'great') {
      if (!zolt.great(frame)) cast = null;
    } else if (k === 'skythrow') {
      // taken where they stand: the strand holds them
      them(skyAim); eyeAt(skyAim); rsky.hold(true, skyAim.clone(), 1 / 60);
      skyFrom.copy(skyAim); slamPoint(skyTo);
    } else if (k === 'skycatch') {
      // the space a little before it, toward them, taken: what they throw is caught in it
      them(tmp); flat.copy(tmp).sub(frame.eye).normalize(); skyAim.copy(frame.eye).addScaledVector(flat, 7); eyeAt(skyAim); rsky.hold(true, skyAim.clone(), 1 / 60); skyCatching = true;
    } else if (k === 'ice') {
      them(skyAim); eyeAt(skyAim);
    }
  }
  /** Each frame of a cast: says when it is done. */
  function casting(dt) {
    castT += dt;
    raise = Math.min(1, raise + dt * 4);
    const k = cast;
    if (k === 'fire') {
      const n = 30 * dt; for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: tip.x + rnd(0.05), y: tip.y, z: tip.z + rnd(0.05), vy: 0.3, life: 0.25, size: [0.05, 0.08], colour: [1, 1, 1], alpha: 0.9 });
      if (castT > 0.45) { throwFire(Math.random() < 0.3 ? 0.8 : 0.25); return true; }
    } else if (k === 'wind') { if (castT > 0.35) { throwWind(); return true; } }
    else if (k === 'frost') {
      aimThem(target);
      const far = tip.distanceTo(target), n = 150 * dt;
      for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const sp = 16 + 6 * Math.random(), life = Math.min(1.1, far / sp); dir.copy(target).sub(tip).normalize(); fx.spawn({ kind: Math.random() < 0.5 ? 1 : 3, x: tip.x, y: tip.y, z: tip.z, vx: dir.x * sp + rnd(0.9), vy: dir.y * sp + rnd(0.9), vz: dir.z * sp + rnd(0.9), life, size: [0.04, 0.09], colour: Math.random() < 0.5 ? [0.3, 0.72, 1] : [0.8, 0.95, 1] }); }
      const g = walker.feet; world.mark(g.x, g.z, 2.5, 1, dt * 1.3); fire.quench(g.x, g.z, 2.5);
      if (castT > 1.4) return true;
    } else if (k === 'explosion') {
      if (blast.gather(dt)) { blast.fire(); them(tmp); return true; }
      if (castT > 9) { blast.cancel(); return true; }
    } else if (k === 'doom') {
      if (rdoom.hold(dt) || castT > 4.5) { rdoom.release(); return true; }
    } else if (k === 'zenith') {
      // (carried up under it, it looks down at them: where it looks is where its sun goes)
      them(tmp); const hx = tmp.x - me.feet.x, hz = tmp.z - me.feet.z; me.yaw = Math.atan2(hx, hz); me.pitch = Math.atan2(me.feet.y + 1.66 - tmp.y + 1, Math.max(3, Math.hypot(hx, hz)));
      if (rzen.hold(dt) || (rzen.phase === 'aloft' && castT > 7.2) || castT > 13) { rzen.release(); me.pitch = 0.04; return true; }
    } else if (k === 'singularity') {
      if (hole.hold(dt) || castT > 3.2) { hole.release(); return true; }
    } else if (k === 'tornado') {
      aimThem(target); target.y = Math.max(world.ground(target.x, target.z), world.water);
      if (twister.steer(target, dt) || castT > 5.5) { twister.release(); return true; }
    } else if (k === 'cleave') {
      // a moment in which its crystal burns white, and then the cut, across them
      if (cleave && cleave.phase !== 'idle' && cleave.phase !== 'aim' && !cleaveMine) clashArmed = true;
      if (castT < CLASH_GATHER) { const n = 40 * dt; for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 3, x: tip.x + rnd(0.05), y: tip.y + rnd(0.05), z: tip.z + rnd(0.05), life: 0.25, size: [0.08, 0.03], colour: [1, 0.85, 0.8] }); return false; }
      aimThem(target); dir.copy(target).sub(eye); const D = dir.length(); dir.normalize();
      const across = tmp.crossVectors(dir, V(0, 1, 0)).normalize().applyAxisAngle(dir, (Math.random() - 0.5) * 2.4), h = Math.tan(0.32);
      const d0 = dir.clone().addScaledVector(across, -h).normalize(), d1 = dir.clone().addScaledVector(across, h).normalize();
      // (theirs met it: the clash, and its own goes nowhere)
      if (clashArmed) { clashArmed = false; const mid = eye.clone().lerp(them(V()), 0.5); clash(mid, V().copy(eye).sub(them(V())), d0, d1); return true; }
      // (the whole of a Cleave, as theirs is: its circles of runes where it cuts, its instant; else, if theirs is out, a slice)
      const whole = cleave?.phase === 'idle';
      if (whole) cleaveMine = true;
      if (whole) cleave.strike(eye.clone(), d0, d1, { by: 'rival', reach: D + 14, D: Math.max(4, Math.min(30, D)), red: 1 }); else cleave?.slice(eye.clone(), d0, d1, D + 14, 'rival');
      // seen as a line of light along it, where they are
      if (!whole) for (let i = 0; i <= 60; i++) { tmp2.copy(d0).lerp(d1, i / 60).normalize(); const p = eye.clone().addScaledVector(tmp2, D); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, vx: rnd(0.3), vy: rnd(0.3), vz: rnd(0.3), life: 0.3 + 0.15 * Math.random(), size: [0.2, 0.06], colour: i % 3 ? [1, 0.2, 0.12] : [1, 0.95, 0.9] }); }
      heard?.('cleave', { what: 'release', span: 0.64 }); heard?.('cleave', { what: 'hit', welds: 10, trees: 0, ground: 0 });
      // (and if they stood in its sheet, they are thrown across it)
      const n = tmp.crossVectors(d0, d1).normalize(); them(tmp2); const off = tmp2.clone().sub(eye).dot(n);
      if (Math.abs(off) < 1.6 && !(barrier && barrier.between(eye, tmp2, 2) >= 0)) { knock.copy(n).multiplyScalar(Math.sign(off || 1) * 12); knock.y = 0; knockT = 0.4; hurtThem?.(25, 'cleave', 0.5); walker.vel.y = Math.max(walker.vel.y, 5); walker.grounded = false; shake = Math.max(shake, 0.3); heard?.('hitSoft'); }
      return true;
    } else if (k === 'purple') {
      aimThem(target).addScaledVector(walker.vel, 0.5); dir.copy(target).sub(eye).normalize();
      // (held until it is gathered, however long it waits to begin: let go only once it is ready)
      purple.hold(purple.phase !== 'ready' && castT < 4.5, eye, dir, dt);
      if (purple.phase === 'fly' || castT > 5) return true;
    } else if (k === 'domain') return castT > 1.2;
    else if (k === 'red') {
      // a moment, and then Red's cone, at them
      if (castT < 0.3) return false;
      gj.red(frame.eye.clone(), them(V()).sub(frame.eye).normalize());
      return true;
    } else if (k === 'redshot') {
      if (castT < 0.3) return false;
      gj.shoot(tip.clone(), them(V()).sub(tip));
      return true;
    } else if (k === 'blue') {
      // Blue opened a little way past them, to drag them toward it, off their feet
      if (castT < 0.35) return false;
      them(tmp); flat.set(tmp.x - me.feet.x, 0, tmp.z - me.feet.z).normalize();
      gj.blue(V(tmp.x + flat.x * 5, Math.max(world.ground(tmp.x + flat.x * 5, tmp.z + flat.z * 5), world.water) + 3, tmp.z + flat.z * 5));
      return true;
    } else if (k === 'hollow') {
      // Blue opened beside them; then Red's light loosed through it: the two made one, there
      if (hollowStep === 0 && castT > 0.3) {
        hollowStep = 1;
        them(tmp); flat.set(me.feet.x - tmp.x, 0, me.feet.z - tmp.z).normalize();
        gj.blue(V(tmp.x + flat.x * 5, Math.max(world.ground(tmp.x + flat.x * 5, tmp.z + flat.z * 5), world.water) + 2.6, tmp.z + flat.z * 5));
      }
      if (hollowStep === 1 && castT > 1.1) { hollowStep = 2; if (gj.blueOpen) gj.shoot(tip.clone(), gj.blueAt.clone().sub(tip)); }
      return castT > 1.3;
    }
    else if (k === 'earth') {
      // circles written on the ground before it, toward them, one after another; then they open
      const n = Math.min(4, Math.floor(castT / 0.15) + 1);
      them(tmp); flat.set(tmp.x - me.feet.x, 0, tmp.z - me.feet.z).normalize();
      for (; earthN < n; earthN++) { const side = (earthN % 2 ? 1 : -1) * (1.5 + 1.5 * Math.random()), out = 3 + 2.6 * earthN; stone.circleAt(V(me.feet.x + flat.x * out - flat.z * side, 0, me.feet.z + flat.z * out + flat.x * side)); }
      if (castT > 0.75) { stone.loose(); return true; }
      return false;
    }
    else if (k === 'zoltraak') {
      // an arc of circles written about itself, over its head from one side to the other; then let go at them
      const T = 0.75, u = Math.min(1, castT / T), a = -1.3 + 2.6 * u;
      zolt.brushTo(0.5 * Math.sin(a), -0.32 * Math.cos(a));
      zolt.hold(castT < T, dt, frame, zMark);
      return castT > T && zolt.phase === 'idle';
    } else if (k === 'great') return zolt.phase !== 'great' && castT > 0.7;
    else if (k === 'skythrow') {
      // held, it turns to where it will throw them, drawing the strand tight; then lets go: they go with it, and strike there
      if (!rsky.grabbing) return true;
      const u = Math.min(1, Math.max(0, (castT - 0.25) / 0.8));
      skyLook.copy(skyFrom).lerp(skyTo, u * u * (3 - 2 * u)); eyeAt(skyLook);
      if (castT < 0.35 && !rsky.holding.rival) { rsky.hold(true, skyLook.clone(), dt); return false; }
      rsky.hold(castT < 1.15, skyLook.clone(), dt);
      return castT >= 1.15;
    } else if (k === 'skycatch') {
      // held until what they threw is in it (or a moment), then turned on them and let go: it goes at them, with it all
      if (!rsky.grabbing) { skyCatching = false; return true; }
      const got = rsky.holding.shots + rsky.holding.purples;
      const turn = castT > 1.6 || (got > 0 && castT > 0.6);
      them(tmp);
      if (turn) { skyLook.lerp(tmp, Math.min(1, dt * 6)); eyeAt(skyLook); } else { skyLook.copy(skyAim); }
      const letGo = turn && skyEye.getWorldDirection(tmp2).dot(tmp.clone().sub(frame.eye).normalize()) > 0.9;
      rsky.hold(!letGo, letGo ? them(V()) : skyAim.clone(), dt);
      if (letGo) skyCatching = false;
      return letGo || castT > 2.6;
    } else if (k === 'ice') {
      // Thin Ice Breaker gathered on them, and struck there
      them(skyAim); eyeAt(skyAim);
      if (castT < 1.25) { rsky.charge(true, skyAim.clone(), dt); return false; }
      rsky.charge(false, skyAim.clone(), dt);
      return true;
    }
    else if (k === 'grid') {
      // a moment in which its crystal burns, then a flying slash at them (or, with none to throw, the lattice)
      if (castT < 0.35) return false;
      if (slashesRef) { aimThem(target).addScaledVector(walker.vel, 0.3); dir.copy(target).sub(frame.eye).normalize(); slashesRef.fire(frame.eye.clone().addScaledVector(dir, 1.5), dir.clone(), (Math.random() - 0.5) * 1.4, 'rival'); return true; }
      aimThem(target).addScaledVector(walker.vel, 0.4); dir.copy(target).sub(frame.eye).normalize();
      let hit = false;
      grid.fire(frame.eye, dir, UP, { owner: 'rival', passed: (C, w) => { if (hit || !grid.within(them(tmp2), C, w)) return; hit = true; if (barrier && barrier.between(frame.eye, tmp2, 2) >= 0) return; knock.copy(w.d).multiplyScalar(14); knock.y = 0; knockT = 0.5; hurtThem?.(20, 'grid', 0.5); walker.vel.y = Math.max(walker.vel.y, 5); walker.grounded = false; shake = Math.max(shake, 0.4); heard?.('hitSoft'); } });
      return true;
    }
    return false;
  }

  const api = {
    get present() { return present; },
    /** What is drawn of them (the dummy or the wizard): copied for afterimages (guardian.js). */
    get figure() { return fig; },
    /** Something reaches it: its ward flares, and turns it. */
    warded(n, key, gap) { warded(n, key, gap); },
    /** Whoever keeps count is told what it takes (onHurt) and what it does to them (onHurtThem): fn(n, key, gap). */
    set onHurt(fn) { hurtMe = fn; }, set onHurtThem(fn) { hurtThem = fn; },
    /** Standing back, while the one it called fights for it. */
    set passive(v) { const on = Boolean(v); if (on && !passive) wait = Math.max(wait, 2.5); passive = on; }, get passive() { return passive; },
    /** Its Doom and its Zenith, for the page to show; and which way it faces. */
    doom: rdoom, zenith: rzen, get yaw() { return me.yaw; },
    /** Where its circles are drawn (sigils.js), and whom its earth's blows are told to (impact frames). */
    set sigils(s) { sigils = s; gj.sigils = s; }, set impact(fn) { stone.impact = fn; impactFn = fn; impactRef = fn; },
    /** It holds off a while (they have just stood again): nothing cast, no blow struck. */
    rest(s) { calm = Math.max(calm, s); wait = Math.max(wait, s); meleeCool = Math.max(meleeCool, s); },
    /** It is thrown (v: m/s): along the ground for a moment, and up. */
    /** Thrown: along v (m/s, and up by v.y), carried for `secs`, slowing by `drag` (a greater blow: longer, less: further). */
    knock(v, secs = 0.6, drag = 3) { stunT = Math.max(0.6, secs); dashT = 0; thrown.set(v.x, 0, v.z); thrownT = secs; thrownDrag = drag; if (v.y > 0) { me.vel.y = Math.max(me.vel.y, v.y); me.grounded = false; } },
    /** Held in the strand of Sky Manipulation (at: where, its middle; null: let go): kept there, drawn out by stretch along dir. */
    hold(at, stretch = 1, dir = null) { if (!at) { heldT = 0; return; } heldT = 0.2; heldAt.copy(at); heldS = stretch; if (dir) heldDir.copy(dir); },
    /** Where it aims, moved: fn(out, from) moves `out` (where they are) to where it will aim instead. */
    set skew(fn) { skewFn = fn; },
    /** The space it stands in folded: it is at `at` (its feet) at once, its way stopped. */
    fold(at) { me.shove(at.x - me.feet.x, at.z - me.feet.z); me.feet.x = at.x; me.feet.z = at.z; me.feet.y = Math.max(world.ground(at.x, at.z), at.y); me.vel.set(0, 0, 0); thrownT = 0; knockT = 0; dashT = 0; },
    /** It is dragged (v: m/s) for this frame. */
    pull(v, dt) { me.shove(v.x * dt, v.z * dt); if (v.y > 0 && !me.grounded) me.vel.y = Math.max(me.vel.y, v.y * 0.5); },
    /** Its fire in the air ({ p, v }), for whoever would see it. */
    get bolts() { return bolts; }, get gusts() { return gusts; },
    /** For trying things: it casts this spell now (fire, wind, zoltraak, great, singularity, tornado, cleave, purple, domain, barrier), if it is casting nothing. */
    /** Training (null: off): { mode: 'still' | 'move' | 'fight', spell: what it casts again and again (or null), every: seconds }. */
    set training(o) { train = o; trainT = 0.5; if (o) { dummyOn = false; dummyFig.visible = false; body.visible = !figure; awake = true; } },
    get training() { return train; },
    /** What it can be made to cast, for training. */
    get spellsKnown() { return Object.keys(COLOURS); },
    castNow(k) {
      if (k === 'slash') k = 'grid'; if (k === 'barrier') { guardT = 0; guardCool = GUARD_WAIT; return true; } if (k === 'sphere') return guard.sphere(V(me.feet.x, me.feet.y + 1.1, me.feet.z)); if (cast || !COLOURS[k]) return false; awake = true; begin(k); return true; },
    /** Its own Hollow Purple (a Cleave cuts it in two: cutBy), ward, Zoltraak and domain. */
    get purple() { return purple; }, get guard() { return guard; }, get zoltraak() { return zolt; }, get domain() { return domain; },
    /** A beam of theirs passes from a to b (great: the great one): if it passes by it, its ward flares. */
    passedBy(a, b, great) { if (present && near(a, b, chest0).d < (great ? 2.6 : 1.1)) warded(great ? 18 : 2.5, great ? 'great' : null, 1); },
    /** What it is casting now (null: nothing), for whoever watches. */
    get casting() { return cast; },
    /** Whether it is dashing out of the way of something. */
    get dashing() { return dashT > 0; },
    /** Its Red and Blue (their instants, for the page and the eye). */
    get gojo() { return gj; },
    /** Its Sky Manipulation (for the page to draw, and for checks). */
    get sky() { return rsky; },
    get shake() { return rsky.shake * 0.5 + gj.shake * 0.7 + stone.shake * 0.5 + shake + (blast.shake ?? 0) * 0.6 + (hole.shake ?? 0) * 0.5 + (twister.shake ?? 0) * 0.4 + (purple.shake ?? 0) * 0.4 + zolt.shake * 0.5; },
    get feet() { return me.feet; },
    /** How space is broken as glass along a line (sky.js glassLine), for the clash. */
    set glassLine(fn) { glassLineFn = fn; },
    /** The flying slashes it throws (slash.js), in place of its lattice. */
    set slashes(s) { slashesRef = s; },
    /** A clash at `at` (two flying slashes met there): as when the Cleaves meet. */
    clashAt(at) { const w = V(Math.random() - 0.5, 0.2, Math.random() - 0.5).normalize(), s0 = V().crossVectors(w, V(0, 1, 0)).normalize(); clash(at, V().copy(me.feet).sub(at).setY(0.3), w.clone().addScaledVector(s0, -0.3).normalize(), w.clone().addScaledVector(s0, 0.3).normalize()); },
    /** How fast the world goes for it: slow while it gathers its Cleave, that they may meet it. */
    get pace() { if (clashT < 0.35) return 0.02; if (clashT < 1.2) return 0.15 + 0.85 * ((clashT - 0.35) / 0.85) ** 2; return (cast === 'cleave' && castT < CLASH_GATHER) || domPend > 0 ? (present ? CLASH_SLOW : 1) : 1; },
    /** The clash seen: the view drawn in, and white a moment. */
    /** The clash: the world in negative for a third of a second, then back by degrees. */
    get neg() { return clashT < 0.3 ? 1 : clashT < 1.1 ? 1 - ((clashT - 0.3) / 0.8) ** 0.7 : 0; },
    get fov() { return clashT < 0.6 ? -16 * (1 - clashT / 0.6) ** 2 : 0; }, get white() { return clashT < 0.18 ? 1 - clashT / 0.18 : 0; },
    /** It goes away, or comes back where it first stood. */
    /** A target dummy in its place: it thinks of nothing and casts nothing, is drawn as a dummy, and goes back where it stood. */
    get dummy() { return dummyOn; },
    set dummy(v) {
      dummyOn = Boolean(v); dummyFig.visible = dummyOn; body.visible = !dummyOn && !figure; if (dummyOn) train = null;
      cast = null; meleeT = -1; awake = false; guard.clear(); zolt.clear(); stone.clear(); gj.clear(); purple.clear(); domain.clear();
      me.feet.set(HOME[0], world.ground(HOME[0], HOME[1]), HOME[1]);
    },
    toggle() { present = !present; fig.visible = present; if (!present) api.reset(true); else { me.feet.set(HOME[0], world.ground(HOME[0], HOME[1]), HOME[1]); awake = false; } },
    reset(keepAway = false) { bolts.length = 0; gusts.length = 0; cast = null; rdoom.clear(); rzen.clear(); me.aloft = null; me.pitch = 0.04; blast.cancel(); hole.release(); twister.release(); purple.clear(); domain.clear(); guard.clear(); zolt.clear(); stone.clear(); gj.clear(); guardT = -1; awake = false; wait = 1.5; for (const k in cool) cool[k] = k === 'domain' ? 20 : 0; if (!keepAway) me.feet.set(HOME[0], world.ground(HOME[0], HOME[1]), HOME[1]); },
    update(dt, realDt) {
      shake = Math.max(0, shake - realDt * 2);
      if (cleaveMine && cleave?.phase === 'idle') cleaveMine = false;
      clashT += realDt;
      // (as many as four thousandths of a second allow, each frame; at least one)
      if (cutsDue.length) { const t0 = performance.now(); do cutsDue.shift()(); while (cutsDue.length && performance.now() - t0 < 4); }
      if (domain.phase !== 'live') domPend = 0;
      if (cast !== 'cleave' && !(domPend > 0)) clashArmed = false;
      // (theirs out while it gathers, even with the world stopped for theirs: they have met it)
      // (theirs struck while it gathers: they meet now, at the instant of theirs, and its own goes nowhere)
      else if (cleave && cleave.phase === 'strike' && !cleaveMine && present) {
        const e0 = V(me.feet.x, me.feet.y + 1.66, me.feet.z), to = them(V()), dd = V().copy(to).sub(e0).normalize();
        const ac = V().crossVectors(dd, V(0, 1, 0)).normalize().applyAxisAngle(dd, (Math.random() - 0.5) * 2.4), hh = Math.tan(0.32);
        clash(e0.clone().lerp(to, 0.5), V().copy(e0).sub(to), dd.clone().addScaledVector(ac, -hh).normalize(), dd.clone().addScaledVector(ac, hh).normalize());
        if (domPend > 0) domPend = 0; else { cast = null; cool.cleave = WAIT.cleave; wait = 1.2; } clashArmed = false;
      }
      // (held in the strand: kept where it is held, off its feet)
      if (heldT > 0) {
        heldT -= realDt;
        const k = Math.min(1, realDt * 10);
        me.shove((heldAt.x - me.feet.x) * k, (heldAt.z - me.feet.z) * k);
        me.feet.y += (Math.max(world.ground(me.feet.x, me.feet.z), heldAt.y - 1.1) - me.feet.y) * k;
        me.vel.set(0, 0, 0); me.grounded = false; stunT = Math.max(stunT, 0.2);
      }
      wardOn = Math.max(0, wardOn - realDt * 3);
      if (themHeldT > 0) {
        themHeldT -= realDt;
        const kk = Math.min(1, realDt * 10);
        walker.shove((themHeldAt.x - walker.feet.x) * kk, (themHeldAt.z - walker.feet.z) * kk);
        walker.feet.y += (Math.max(world.ground(walker.feet.x, walker.feet.z), themHeldAt.y - 1.1) - walker.feet.y) * kk;
        walker.vel.set(0, 0, 0); walker.grounded = false;
      }
      rsky.update(realDt);
      if (thrownT > 0 && dt > 0) { me.shove(thrown.x * dt, thrown.z * dt); thrownT -= dt; thrown.multiplyScalar(Math.exp(-dt * thrownDrag)); }
      // its great spells go on whatever it is doing
      // its Doom: left open only while it is casting it; while it is open over them they are drawn up and ground, and as it shuts they are thrown
      rdoom.update(dt, realDt, camera); rzen.update(dt, realDt, camera);
      if (cast !== 'doom' && rdoom.phase === 'open') rdoom.release();
      if (cast !== 'zenith' && (rzen.phase === 'form' || rzen.phase === 'rise' || rzen.phase === 'aloft')) { rzen.release(); me.pitch = 0.04; }
      {
        const f = walker.feet, G = rdoom.ground, d = Math.hypot(f.x - G.x, f.z - G.z);
        if (rdoom.phase === 'open' && d < rdoom.reach && dt > 0) {
          const k = (1 - d / rdoom.reach) * rdoom.grip;
          walker.vel.y += 30 * k * dt; if (k > 0.45) walker.grounded = false;
          if (d > 0.5) walker.shove(((G.x - f.x) / d) * 4 * k * dt, ((G.z - f.z) / d) * 4 * k * dt);
          // (a ward over them takes it: the one all round them does)
          if (!stopped(rdoom.centre, 0)) hurtThem?.(1.2 + 1.8 * k, 'doom', 0.5);
        }
        if (rdoom.phase === 'shut' && doomWas2 === 'open' && d < rdoom.reach * 1.15) { const k = 1 - d / (rdoom.reach * 1.15), l = Math.max(d, 0.5); if (!stopped(rdoom.centre, 2)) hurtThem?.(6 + 10 * k, 'doomShut', 0); walker.vel.x += ((f.x - G.x) / l) * 9; walker.vel.z += ((f.z - G.z) / l) * 9; walker.vel.y = Math.max(walker.vel.y, 6); walker.grounded = false; }
        doomWas2 = rdoom.phase;
        // its sun come down: whoever stands in its circle is burnt and thrown
        const down = rzen.landed >= 0;
        // (its own sun, caught in a strand and thrown back: it lands on it, and not on them)
        if (down && !sunWas2 && rzen.turned) { const S = rzen.ground, reach = rzen.reach * 1.1 + 3, dr = Math.hypot(me.feet.x - S.x, me.feet.z - S.z); if (dr < reach) { const k = 1 - dr / reach, l = Math.max(dr, 0.5); hurtMe?.(30 + 45 * k, 'zenith', 0); thrown.set(((me.feet.x - S.x) / l) * 16, 0, ((me.feet.z - S.z) / l) * 16); thrownT = 1; thrownDrag = 3; me.vel.y = Math.max(me.vel.y, 9); me.grounded = false; stunT = Math.max(stunT, 1); } }
        else if (down && !sunWas2) { const S = rzen.ground, reach = rzen.reach * 1.1 + 3, ds = Math.hypot(f.x - S.x, f.z - S.z); if (ds < reach) { const k = 1 - ds / reach, l = Math.max(ds, 0.5); if (!stopped(tmp.set(S.x, S.y + 2.5, S.z), 3)) hurtThem?.(14 + 32 * k, 'zenith', 0); walker.vel.x += ((f.x - S.x) / l) * 14; walker.vel.z += ((f.z - S.z) / l) * 14; walker.vel.y = Math.max(walker.vel.y, 8); walker.grounded = false; } }
        sunWas2 = down;
      }
      blast.update(dt, realDt, camera.position); hole.update(dt, realDt, camera.position); twister.update(dt, realDt, camera.position); purple.update(dt, realDt, camera.position);
      domain.update(dt, realDt, camera.position);
      guard.update(realDt, realDt); guard.sphereAt(V(me.feet.x, me.feet.y + 1.1, me.feet.z)); zolt.aim(them(V())); zolt.update(realDt); stone.update(dt, realDt); gj.update(dt, realDt, camera.position);
      // (where it looks from: its eye, at them)
      frame.eye.copy(me.feet).setY(me.feet.y + 1.66); them(tmp); lookM.lookAt(frame.eye, tmp, UP); frame.quat.setFromRotationMatrix(lookM);
      // its ward stops what of theirs comes through it: fire, and Hollow Purple leaves nothing of it
      for (const b of spells?.bolts ?? []) { const i = guard.between(b.p, tmp.copy(b.p).addScaledVector(b.v, 0.04), 1); if (i >= 0) deflect(b, guard.normal(i, V())); }
      if (spells?.purple?.phase === 'fly') guard.ball(spells.purple.centre, spells.purple.radius);
      // drawing its ward: a spiral of cells before it, in a third of a second, then set
      if (guardT >= 0) {
        guardT += realDt;
        const a = guardT * 26, r = Math.min(0.34, guardT * 1.5);
        guard.brushTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
        guard.hold(guardT < GUARD, realDt, frame);
        if (guardT >= GUARD) guardT = -1;
      }
      guardCool = Math.max(0, guardCool - realDt);
      // its domain, while it stands: a Cleave across them every second or so, from its eye, quick, in black and red
      if (domain.phase === 'live' && domain.kind === 'classic') {
        if (domPend <= 0 && cleave && cleave.phase === 'idle' && (domStrike -= realDt) <= 0) { domStrike = 1.3; domPend = DOM_GATHER; raise = 1; crystalMat.color.set(COLOURS.cleave).multiplyScalar(2.8); heard?.('cleave', { what: 'draw' }); }
        if (domPend > 0 && (domPend -= dt) <= 0 && cleave && cleave.phase === 'idle') {
          them(tmp); dir.copy(tmp).sub(frame.eye); const D = dir.length(); dir.normalize();
          const across = tmp2.crossVectors(dir, UP).normalize().applyAxisAngle(dir, Math.random() * Math.PI), h = Math.tan(0.35);
          cleave.strike(frame.eye.clone(), dir.clone().addScaledVector(across, -h).normalize(), dir.clone().addScaledVector(across, h).normalize(), { by: 'rival', reach: D + 10, red: 1, circle: true, after: true, hold: false }); cleaveMine = true;
          strike(tmp.clone().addScaledVector(across, 0.5), 4, 1.1, 14);
        }
      } else if (domain.phase === 'live' && cleave && cleave.phase === 'idle' && (domStrike -= realDt) <= 0) {
        domStrike = 0.53;
        them(tmp); dir.copy(tmp).sub(frame.eye); const D = dir.length(); dir.normalize();
        const across = tmp2.crossVectors(dir, UP).normalize().applyAxisAngle(dir, Math.random() * Math.PI), h = Math.tan(0.35);
        cleave.strike(frame.eye.clone(), dir.clone().addScaledVector(across, -h).normalize(), dir.clone().addScaledVector(across, h).normalize(), { by: 'rival', reach: D + 10, red: 1, circle: true, after: false, pace: 12, stops: false, hold: false }); cleaveMine = true;
        strike(tmp.clone().addScaledVector(across, 0.5), 3, 0.9, 8);
      }
      // and what they do to whoever is near: the explosion's blow, the singularity's throw, the tornado's grip, the purple's touch
      if (blast.phase === 'boom' && blastWas !== 'boom') { heard?.('golem', { what: 'slam' }); strike(blast.centre, 16, 1.4); }
      blastWas = blast.phase;
      if (hole.phase === 'burst' && holeWas !== 'burst') strike(hole.centre, 22, 1.2);
      if (hole.open && dt > 0) { them(tmp); const gx = hole.ground.x - tmp.x, gz = hole.ground.z - tmp.z, gl = Math.hypot(gx, gz); if (gl < 30 && gl > 1) walker.shove((gx / gl) * 4 * dt * (1 - gl / 30), (gz / gl) * 4 * dt * (1 - gl / 30)); }
      holeWas = hole.phase;
      if (twister.busy && dt > 0) { them(tmp); const tx = tmp.x - twister.base.x, tz = tmp.z - twister.base.z, tl = Math.hypot(tx, tz); if (tl < 7 && tl > 0.1) { walker.shove((-tz / tl * 9 - tx / tl * 2) * dt, (tx / tl * 9 - tz / tl * 2) * dt); if (walker.feet.y - world.ground(walker.feet.x, walker.feet.z) < 3.5) { walker.vel.y = Math.max(walker.vel.y, 3); walker.grounded = false; } } }
      // (its Hollow Purple leaves nothing of a ward where it passes)
      if (purple.phase === 'fly' && barrier) barrier.ball(purple.centre, purple.radius);
      if (purple.phase === 'fly' && them(tmp).distanceTo(purple.centre) < 4) strike(purple.centre, 6, 1.4, 50, 'purple');
      // they are carried where they were thrown
      if (knockT > 0 && dt > 0) { walker.shove(knock.x * dt, knock.z * dt); knockT -= dt; knock.multiplyScalar(Math.exp(-dt * 4)); }
      twin(realDt);
      if (!present || dt <= 0) { fig.visible = present; return; }
      // (where its eye, chest and staff's crystal are)
      fig.position.copy(me.feet); fig.rotation.y = me.yaw; stretched(realDt); fig.updateMatrixWorld(true);
      eye.copy(me.feet).setY(me.feet.y + 1.66); chest0.copy(me.feet).setY(me.feet.y + 1.1);
      crystal.localToWorld(tip.set(0, 1.4, 0));
      const f = walker.feet, dx = f.x - me.feet.x, dz = f.z - me.feet.z, d = Math.hypot(dx, dz);
      // (a target dummy: no mind of its own, nothing cast, never woken)
      if (dummyOn) awake = false;
      else if (!awake) { if (d < WAKE) { awake = true; heard?.('golem', { what: 'raise' }); } }
      // its bolts and gusts in the air
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life += dt; b.v.y -= 3.2 * dt; tmp2.copy(b.p); b.p.addScaledVector(b.v, dt);
        // (a ward of theirs in its way: it bursts on it)
        const cell = barrier ? barrier.between(tmp2, b.p, 1) : -1;
        if (cell >= 0) { barrier.where(cell, b.p); burst(b.p, b.big); bolts.splice(i, 1); continue; }
        const n = 90 * dt; for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: b.p.x + rnd(0.15), y: b.p.y + rnd(0.15), z: b.p.z + rnd(0.15), vx: b.v.x * 0.12, vy: b.v.y * 0.12 + 0.8, vz: b.v.z * 0.12, life: 0.3, size: [0.15 + 0.2 * b.big, 0.3 + 0.3 * b.big], colour: [1, 1, 1] });
        const floor = Math.max(world.ground(b.p.x, b.p.z), world.water);
        if (b.p.y <= floor + 0.1 || b.life > 4 || them(tmp).distanceTo(b.p) < 1.2 || ruin?.touches(b.p, 0.3)) { if (b.p.y < floor) b.p.y = floor; burst(b.p, b.big); bolts.splice(i, 1); }
      }
      for (let i = gusts.length - 1; i >= 0; i--) {
        const g = gusts[i];
        g.t += dt; g.x += g.dx * g.speed * dt; g.z += g.dz * g.speed * dt;
        const y = world.ground(g.x, g.z), n = 110 * dt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide), back = 8 * Math.random(); fx.spawn({ kind: 5, x: g.x - g.dz * s - g.dx * back, y: y + 0.3 + 3 * Math.random() ** 2, z: g.z + g.dx * s - g.dz * back, vx: g.dx * g.speed * 1.1, vy: rnd(1), vz: g.dz * g.speed * 1.1, life: 0.35, size: [0.03, 0.03], colour: [0.94, 1, 0.97], alpha: 0.5, rot: 55 + 70 * Math.random() }); }
        fire.fan(g.x, g.z, g.dx, g.dz, g.wide); ruin?.push(g.x, g.z, g.dx, g.dz, g.wide, 20, dt); ruin?.gust(g.x, g.z, g.dx, g.dz, g.wide, 0.8);
        const ax = f.x - g.x, az = f.z - g.z;
        if (!g.hit && Math.abs(ax * g.dz - az * g.dx) < g.wide && Math.abs(ax * g.dx + az * g.dz) < 2 && barrier?.between(tmp.set(g.x - g.dx * 3, f.y + 1.2, g.z - g.dz * 3), them(tmp2), 1) >= 0) { g.hit = true; }
        if (!g.hit && Math.abs(ax * g.dz - az * g.dx) < g.wide && Math.abs(ax * g.dx + az * g.dz) < 2) { g.hit = true; knock.set(g.dx * 16, 0, g.dz * 16); knockT = 0.6; hurtThem?.(8, 'gust', 0.5); walker.vel.y = Math.max(walker.vel.y, 4); walker.grounded = false; heard?.('hitSoft'); }
        if (g.t >= g.life) gusts.splice(i, 1);
      }
      // what of theirs reaches it: it is struck
      for (const b of spells?.bolts ?? []) if (b.p.distanceTo(chest0) < 1.2) { warded(8 + 8 * b.big); b.life = 99; }
      if (spells?.purple?.phase === 'fly' && spells.purple.centre.distanceTo(chest0) < 4) warded(60, 'purple', 1);
      if (spells?.blast?.shockP > 0.3 && Math.hypot(spells.blast.centre.x - me.feet.x, spells.blast.centre.z - me.feet.z) < 14) warded(25, 'blast', 1);
      // it faces them, keeps its distance, circles, and casts
      const inp = { move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, sprint: false, jump: false, jumpHeld: false };
      // (the dummy, thrown out of its place, goes back to it a while after the last blow)
      if (dummyOn) {
        homeT = thrownT > 0 || stunT > 0 || !me.grounded ? 0 : homeT + dt;
        const hx = HOME[0] - me.feet.x, hz = HOME[1] - me.feet.z, hd = Math.hypot(hx, hz);
        if (homeT > 1.5 && hd > 0.6) { me.yaw = Math.atan2(hx, hz); inp.move.y = 1; inp.sprint = hd > 6; }
        else if (hd <= 0.6) { const ty = Math.atan2(walker.feet.x - me.feet.x, walker.feet.z - me.feet.z); me.yaw += Math.atan2(Math.sin(ty - me.yaw), Math.cos(ty - me.yaw)) * Math.min(1, dt * 4); }
        stunT = Math.max(0, stunT - dt);
      }
      if (train && !dummyOn) awake = true;
      const moves = !train || train.mode !== 'still', fights = !train || train.mode === 'fight';
      if (awake) {
        me.yaw = Math.atan2(dx, dz);
        strafeT -= dt; if (strafeT <= 0) { strafe = Math.random() < 0.5 ? -1 : 1; strafeT = 1.5 + 2.5 * Math.random(); }
        inp.move.y = d > FAR ? 1 : d < NEAR ? -1 : 0;
        inp.move.x = cast ? strafe * 0.4 : strafe;
        // (struck a moment ago: it reels, and neither walks nor dashes)
        stunT = Math.max(0, stunT - dt); if (stunT > 0) { inp.move.x = inp.move.y = 0; inp.sprint = false; }
        inp.sprint = d > FAR + 10 || d < NEAR - 5;
        if (!moves) { inp.move.x = inp.move.y = 0; inp.sprint = false; }
        // out of the way of what comes at it
        dashWait = Math.max(0, dashWait - dt);
        // their Hollow Purple coming at it: more often than not it is cut in two, a Cleave across it from the staff
        const theirs = spells?.purple;
        if (theirs?.phase !== 'fly') parried = false;
        else if (!parried && cleave) {
          // (only when it is coming at it, and near: never as it leaves their staff)
          const c = theirs.centre, far = c.distanceTo(chest0), toward = tmp.copy(chest0).sub(c).normalize().dot(spells.purple.way ?? tmp);
          if (far < 14 && far > 5 && toward > 0.85) {
            parried = true;
            if (Math.random() < 0.5) {
              dir.copy(c).sub(eye); const D = dir.length(); dir.normalize();
              const across = tmp.crossVectors(dir, V(0, 1, 0)).normalize().applyAxisAngle(dir, (Math.random() - 0.5) * 1.6), h = Math.tan(0.3);
              const d0 = dir.clone().addScaledVector(across, -h).normalize(), d1 = dir.clone().addScaledVector(across, h).normalize();
              cleave.slice(eye.clone(), d0, d1, D + 8, 'rival');
              for (let i = 0; i <= 90; i++) { tmp2.copy(d0).lerp(d1, i / 90).normalize(); const p = eye.clone().addScaledVector(tmp2, D); fx.spawn({ kind: 3, x: p.x, y: p.y, z: p.z, life: 0.6, size: [0.45, 0.12], colour: i % 3 ? [1, 0.2, 0.12] : [1, 0.95, 0.9] }); }
              heard?.('cleave', { what: 'release', span: 0.6 });
              raise = 1; crystalMat.color.set(COLOURS.cleave).multiplyScalar(2.4);
            }
          }
        }
        // their flying slash coming at it: more often than not a Cleave across it, from the staff, and it is cut in two
        if (slashesRef && cleave && !dummyOn) for (const s of slashesRef.near(chest0, 32, 'me')) {
          if (slashSeen.has(s)) continue;
          const to = tmp.copy(chest0).sub(s.p), d = to.length();
          if (d < 7 || to.normalize().dot(s.dir) < 0.75) continue;
          slashSeen.add(s);
          if (Math.random() < 0.7) {
            dir.copy(s.p).addScaledVector(s.dir, 0.12 * 72 * 0.05).sub(eye); const D = dir.length(); dir.normalize();
            const across = tmp2.crossVectors(dir, V(0, 1, 0)).normalize().applyAxisAngle(dir, (Math.random() - 0.5) * 1.2), h = Math.tan(0.35);
            cleave.slice(eye.clone(), dir.clone().addScaledVector(across, -h).normalize(), dir.clone().addScaledVector(across, h).normalize(), D + 10, 'rival');
            heard?.('cleave', { what: 'release', span: 0.7 }); raise = 1; crystalMat.color.set(COLOURS.cleave).multiplyScalar(2.6);
          }
        }
        const from = threat(V());
        // (what they throw at it: as often as not taken in the sky and sent back at them)
        const thrown = (spells?.purple?.phase === 'fly') || (spells?.zoltraak && (spells.zoltraak.phase === 'fire' || spells.zoltraak.phase === 'great'));
        // (a cast just begun is given up for it; one well under way, or a great one, is not)
        const free = !cast || (castT < 0.3 && !['skythrow', 'ice', 'domain', 'great', 'purple', 'hollow'].includes(cast));
        if (thrown && from && fights && free && meleeT < 0 && cool.skycatch <= 0 && !dummyOn && Math.random() < 0.6) { if (cast) { zolt.clear?.(); cast = null; } begin('skycatch'); }
        // (a ward drawn in its way, more often than not when it can; else out of the way)
        if (from && fights && !fleeing && guardCool <= 0 && guardT < 0 && Math.random() < 0.55) { guardCool = GUARD_WAIT; if (Math.random() < 0.5) guard.sphere(V(me.feet.x, me.feet.y + 1.1, me.feet.z)); else guardT = 0; raise = 1; crystalMat.color.set('#7fe8ff').multiplyScalar(2.4); }
        else if (from && moves && dashWait <= 0 && dashT <= 0 && stunT <= 0) {
          // to the side of the way it comes, the side away from where it is going
          dash.set(from.z, 0, -from.x).normalize(); if (Math.random() < 0.5) dash.negate();
          if (fleeing) dash.set(me.feet.x - run.x, 0, me.feet.z - run.z).normalize();
          dashT = DASH_T; dashWait = DASH_WAIT; jump = Math.random() < 0.35;
          // (in the air, it dashes up as well as aside)
          if (!me.grounded) { me.vel.y = Math.max(me.vel.y, LIFT * 0.6); glideT = GLIDE; }
          heard?.('windThrow', { charge: 0.3 });
          for (let i = 0; i < 26; i++) fx.spawn({ kind: 5, x: me.feet.x + rnd(0.4), y: me.feet.y + 0.3 + 1.4 * Math.random(), z: me.feet.z + rnd(0.4), vx: -dash.x * 10 + rnd(2), vy: rnd(1), vz: -dash.z * 10 + rnd(2), life: 0.35, size: [0.03, 0.03], colour: [0.75, 0.95, 1], alpha: 0.6, rot: 40 + 40 * Math.random() });
        }
        if (dashT > 0) { me.shove(dash.x * DASH * dt, dash.z * DASH * dt); dashT -= dt; }
        // to the air: a dash up and aside, round them, and a glide down after; again, up to CHAIN times, before it lands
        airWait -= dt;
        const goUp = (me.grounded && airWait <= 0) || (!me.grounded && glideT > 0 && glideT < 0.45 && chain < CHAIN && Math.random() < 0.6);
        if (goUp && moves && dashT <= 0 && stunT <= 0) {
          chain = me.grounded ? 1 : chain + 1;
          // (aside round them, and nearer or further as it wants to be)
          const sx = -dz / (d || 1), sz = dx / (d || 1), keep = d > FAR * (passive ? 1.7 : 1) ? 0.6 : d < NEAR * (passive ? 2.4 : 1) ? -0.6 : 0;
          dash.set(sx * strafe + (dx / (d || 1)) * keep, 0, sz * strafe + (dz / (d || 1)) * keep).normalize();
          dashT = DASH_T; me.vel.y = LIFT; me.grounded = false; glideT = GLIDE;
          if (Math.random() < 0.4) strafe = -strafe;
          heard?.('windThrow', { charge: 0.4 });
          for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283; fx.spawn({ kind: 7, x: me.feet.x + Math.cos(a) * 0.6, y: me.feet.y + 0.2, z: me.feet.z + Math.sin(a) * 0.6, vx: Math.cos(a) * 1.5, vy: -0.5, vz: Math.sin(a) * 1.5, life: 0.45, size: [0.2, 0.3], colour: [1, 0.55, 0.65] }); }
        }
        // the glide: down slowly, and wisps of air off it
        if (glideT > 0) {
          glideT = Math.max(0, glideT - dt);
          if (!me.grounded) { me.vel.y = Math.max(me.vel.y, -SINK); if (Math.random() < 25 * dt) fx.spawn({ kind: 5, x: me.feet.x + rnd(0.3), y: me.feet.y + 0.3 + Math.random(), z: me.feet.z + rnd(0.3), vx: rnd(1), vy: 1.5, vz: rnd(1), life: 0.4, size: [0.014, 0.014], colour: [1, 0.8, 0.85], alpha: 0.5, rot: 30 + 30 * Math.random() }); }
        }
        if (me.grounded && chain > 0 && glideT <= 0) { chain = 0; airWait = AIR_WAIT[0] + (AIR_WAIT[1] - AIR_WAIT[0]) * Math.random(); }
        if (jump && me.grounded) { inp.jump = true; jump = false; }
        // casts: one at a time, and a breath between
        for (const k in cool) cool[k] = Math.max(0, cool[k] - dt);
        // close in, the staff: three blows, the last throws them (and nothing cast meanwhile)
        meleeCool = Math.max(0, meleeCool - dt);
        if (meleeT >= 0) {
          meleeT += dt; raise = 1;
          const at = [0.25, 0.55, 0.9];
          while (meleeN < 3 && meleeT >= at[meleeN]) {
            meleeN++;
            if (them(V()).distanceTo(chest0) < 3.8) { const last = meleeN === 3; if (strike(chest0.clone().addScaledVector(them(V()).sub(chest0).normalize(), -0.6), 4.5, last ? 1.3 : 0.55, last ? 10 : 5)) impactFn?.(them(V()), last ? 0.08 : 0.035); }
            heard?.('cleave', { what: 'draw' });
          }
          if (meleeT > 1.15) { meleeT = -1; meleeCool = 3.5; }
        } else if (fights && !passive && !cast && d < 3.2 && meleeCool <= 0 && Math.random() < 0.08) { meleeT = 0; meleeN = 0; }
        if (meleeT >= 0) { /* (striking with the staff) */ }
        else if (cast) { if (casting(dt)) { cool[cast] = WAIT[cast] * (0.8 + 0.4 * Math.random()) * (passive ? 2 : 1); cast = null; wait = passive ? 3.2 + 2.6 * Math.random() : 0.8 + 0.9 * Math.random(); } }
        else if (fights && (wait -= dt) <= 0 && dashT <= 0) { const k = choose(d); if (k) begin(k); else wait = 0.5; }
        // (training: the one attack, again and again, at its pace)
        // (one that is still out, its last not yet done, waits for it: else it would be cast for nothing)
        const ready = train?.spell !== 'purple' || purple.phase === 'idle';
        if (train?.spell && !cast && meleeT < 0 && (trainT -= dt) <= 0 && ready) {
          trainT = train.every;
          if (train.spell === 'melee') { meleeT = 0; meleeN = 0; } else api.castNow(train.spell);
        }
      }
      if (!cast) raise = Math.max(0, raise - dt * 3);
      me.update(dt, inp);
      // the figure: where it stands, a sway as it walks, the staff raised to cast
      fig.position.copy(me.feet); fig.rotation.y = me.yaw; stretched(realDt);
      body.rotation.x = 0.08 * Math.min(1, me.speed / 4) + (dashT > 0 ? 0.25 : 0) + (!me.grounded ? 0.12 : 0);
      body.position.y = 0.03 * Math.abs(Math.sin(me.stride * 3.4));
      arm.rotation.x = -0.4 - 1.5 * raise; arm.rotation.z = -0.1; staff.rotation.x = -arm.rotation.x - 0.15 + 0.5 * raise;
      if (!cast) crystalMat.color.setRGB(2, 0.6, 0.3);
      eyeMat.color.copy(crystalMat.color);
    },
  };
  return api;
}
