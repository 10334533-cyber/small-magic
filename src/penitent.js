// The Penitent: Brother Ansel, called into the meadow as Sister Lize is (lize.js), and as much against them.
//
// He was of her house. He kept its fast, and went on keeping it when the others had done, forty years; and what he
// would not feed grew in him. He is a tall gaunt man in what is left of a habit, a rope about him, an empty bowl at
// it, his eyes bound in linen: and out of his back, between his shoulders, the briar. Black cane, thorned, in leaf,
// a rose open on it here and there. He does not want it. It does what he will not.
//
// Held, the words are said, a line at a time, and the last is his name. Let go before it and nothing comes. Hold on,
// and the eye is taken: briar comes up through the ground in a line from whoever called him to a place ahead; the
// ground breaks there, and he is lifted out of it, his hands joined, his head down. Four canes unfold from his back,
// one after another, and each is cracked once across the ground. He lifts his head. "Forgive me." And all four come
// down round whoever called him. Then the eye is let go.
//
// He walks, his hands joined, and does not lift them; and the briar fights. A cane is drawn back over his shoulder,
// the roses on it alight, and thrown at them like a whip: one; or three, each from another side. One goes into the
// ground at his feet and comes up under them, where a mark was drawn. Come close, and two of them go round him low,
// to be jumped. They set themselves in the ground and throw him: he comes down on them, canes first. And he is
// hungry. A cane goes out for them and, if it has them, draws them in across the ground to his hands; and he feeds;
// and what was done to him is some of it undone; and he throws them from him. Struck hard while he has them, he lets
// go. And once, hurt, he kneels and puts every cane into the ground; the ground about them is marked, ring within
// ring; and it comes up, ring after ring, outward, and last of all under where they stood. Between the rings nothing
// comes up; what is done to him while he kneels may break it.
//
// Twice he raises his garden about them, the Enclosed Garden: a hedge of thorn all round, an arcade cut in it, a
// vault of woven cane over it and a great rose of light at its crown. In it the ground comes up under them without a
// pause; none leave it; and he is fed by whatever is torn in it.
//
// Brought to half, he stops asking to be forgiven. The briar comes out of him as it will: ten canes, thicker, every
// rose alight; what he can take is made more. And from then nothing more comes out of the ground: it is all him. Four
// of his canes are legs to him: set in the ground, they lift him and carry him over it at a run, and from them he hangs
// in the air. His thorned hand is for them, three strokes and five, each sooner than the last. He binds three canes into
// one, a club with a knot for a head, and brings it down on them, or round across them: and they are thrown a long way.
// A cane goes out for them from far off, again and again; and what it has, it whirls about him and beats on the ground
// twice before it lets go; or draws up into the air; or brings in to be fed on. A cane up from under them, and they are
// in the air with him: he goes after them hung from his canes, strikes them from one place to another, each sooner than
// the last, and then all his club comes down on them and they are put into the ground. His garden, the second time, has
// nothing of the ground in it either: in it he is only quicker. And twice, brought low, he goes up on his canes, binds
// six of them into one great club and holds it over him; the day goes dim and red; and it falls along the ground
// before him. What is done to him while he holds it up may break it.
//
// Brought down, he kneels; the briar falls from him and is petals; and he goes to ash, upward. And if he fells
// whoever called him, he turns from them and the ground takes him back.
//
// Whatever he does is settled before it is done, and comes where it was settled: on a mark on the ground (not
// drawn: whoever plays asked that the fight be left clear of them; ?marks in the address draws them). A round
// where a cane of his back will crack, where a great briar will strike, where his hand, his club, a cane sent to take
// hold, the light of his garden's rose, or he himself will come down; a ring about him where his club will go round.
// Each is red while it still goes with them; then it is settled: it stays where it is and its rim burns white, a
// third of a second before the blow for a small round, longer the wider it is. From then, whoever's middle is within
// it when the blow falls is struck, and no one who is not: to move when it is settled is to be missed
// (tools/penitent-dodge.mjs counts how often that is so). There are no lines drawn through the air.
//
// And the ground is his from the first, without a pause, as the king's treasury is the king's (king.js), but gentler:
// twice a second or so a round is marked near them, or under them, or where they are going, and a briar comes up out of
// it, strikes whoever is still within it, and stands there until it is destroyed. They are slight, and take little.
//
//   hold(down, dt, realDt, feet, yaw, aim)   each frame while it is in hand
//   update(dt, realDt)                       each frame, whatever is in hand
//   pace, fov, shake, white, view, locked, charge, dark, carried, frame   what it does to the world and the eye
import * as THREE from 'three';
import { onlyShown } from './cull.js';
import { loadBody } from './lize-body.js';
import { createStatus } from './entities.js';
import { AIR } from './air.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;
const UP = V(0, 1, 0);

/** He is made in metres (1.93 to the top of his head); how high his ankle is; how much he can take; how far ahead he comes. */
const S = 1.0, TALL = 1.93, ANKLE = 0.105, LIFE = 22800, AHEAD = 13;
/** How much of what each of his blows is written to take it takes (asked for: that he take as much a second as Mahoraga does, tools/boss-dps.mjs). Every blow of his goes by `deal`, or says it for itself where he has someone in his hold. */
const MIGHT = 2;
/** With the briar out of him as it will, what he can take is so many times what it was. */
const SECOND = 2.5;
const WORDS = ['I kept the fast forty years…', '…and it grew in me.', 'Ansel'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
/** His coming, after the last word (s): the briar has run to the place; the ground breaks; he is out of it; his canes unfold; the word; they come down; he stands so; the eye is let go. */
const BEAT = { creep: 1.2, rise: 1.35, risen: 3.3, canes: 3.5, word: 5.5, slam: 6.3, pose: 7.0, free: 8.1 };
const GRAV = 26, WALK = 2.3, RUN = 8.2, STRIDE = 12;
const HP_NAME = 'Ansel · The Penitent', HP_NAME2 = 'Ansel · The Briar';
const ROSE = [0.75, 0.05, 0.1], BLOOD = [0.42, 0.02, 0.05], DUST = [0.36, 0.31, 0.26], BARK = [0.1, 0.07, 0.05];
/** The instant held, in his colours (page.js `pyre`): the dark of the cane, rose, the pale of a petal. */
const FRAME_PAL = [[0.07, 0.01, 0.02], [0.86, 0.06, 0.14], [1.0, 0.78, 0.76]];
/** How long each thing he does takes (s; 99: until it is done), and how long before he does it again. */
const DUR = { clutched: 99, lash: 1.0, lashes: 99, spear: 1.15, sweep: 1.15, backstep: 99, pounce: 99, devour: 99, grab: 99, skyward: 99, garden: 3.0, claws: 99, maul: 1.5, batter: 1.4, rush: 99, greatmaul: 99, ascend: 3.0, thicket: 99, flinch: 0.4, reel: 1.6 };
const COOL = { lash: 0.5, lashes: 2.4, spear: 2.2, sweep: 3, backstep: 3.2, pounce: 3.4, devour: 9, claws: 1.5, grab: 3.4, skyward: 5.5, maul: 2.6, batter: 2.8, rush: 2.2 };
/** Where the briar comes out of him (tools/penitent-model.py: as he is made, y up, facing +z): each stump's end, and the way it points. Four; and two more when it comes as it will. */
const ROOTS = [
  { at: [0.085, 1.585, -0.215], way: [0.5, 0.67, -0.55] }, { at: [-0.085, 1.585, -0.215], way: [-0.5, 0.67, -0.55] },
  { at: [0.115, 1.43, -0.225], way: [0.72, -0.14, -0.68] }, { at: [-0.115, 1.43, -0.225], way: [-0.72, -0.14, -0.68] },
  { at: [0.03, 1.52, -0.24], way: [0.22, 0.92, -0.32] }, { at: [-0.03, 1.5, -0.24], way: [-0.22, 0.92, -0.32] },
  { at: [0.07, 1.36, -0.23], way: [0.55, -0.35, -0.75] }, { at: [-0.07, 1.36, -0.23], way: [-0.55, -0.35, -0.75] },
  { at: [0.05, 1.3, -0.22], way: [0.3, -0.5, -0.8] }, { at: [-0.05, 1.3, -0.22], way: [-0.3, -0.5, -0.8] },
];
/** Where each cane is held when it has nothing to do: as he faces (m): the upper pair up over his shoulders and before him, the lower out to his sides, the last two high behind. */
const IDLE = [[1.0, 2.75, 0.75], [-1.0, 2.75, 0.75], [1.9, 1.15, 0.2], [-1.9, 1.15, 0.2], [0.7, 3.5, -0.5], [-0.7, 3.5, -0.5], [1.5, 0.7, -1.2], [-1.5, 0.7, -1.2], [0.9, 2.1, -1.7], [-0.9, 2.1, -1.7]];
/** The Thicket: how long he kneels (s), how long before it comes that it no longer follows them, its rings (m from where they stood), how wide each is, and how much done to him as he kneels breaks it. */
const THICK = { hold: 3.0, set: 0.85, rings: [6, 11, 16, 21], band: 1.15, heart: 3.2, breaks: 950 };
/** How much of his life a feeding gives him back; how much done to him while he has them makes him let go. */
const FED = 0.055, LETS_GO = 240;
/** The great blow: how long he holds it up (s), how long before it falls that it no longer follows them, how far it reaches and how wide (m), and how much done to him as he holds it up breaks it. */
const GREAT = { hold: 2.8, set: 0.7, long: 22, wide: 2.8, breaks: 950 };
/** How many of his canes are arms (the rest, when the briar is out as it will, are what he hangs from); how high he hangs as he goes, and for what he does from the air (m). */
const ARMS = 6, HANG = 2.3, FLOAT2 = { lash: 1.9, lashes: 1.9, grab: 1.9, batter: 1.2, rush: 2.6, garden: 2.2 };
/**
 * How long before a blow falls the place it will fall on is settled, and is shown settled (s): what comes along a line
 * (a cane thrown, a great briar's lash); his hand; a cane sent to take hold; his club brought down; his club brought
 * round; the light of his garden's rose. The wider the place, the longer: so that whoever moves when it is settled is
 * out of it. And how wide each thing is (m): what is drawn is so wide, and what is struck is whoever's middle is within
 * it (`BODY`: a body's breadth, and a hand's more, taken off what strikes). `SPROUT`: the briars that come up out of
 * the ground of themselves the whole fight: how long between them as he is first and after (s, about), how wide the
 * round each comes up in, how long it is marked before, what it takes, and how many stretches tall it stands.
 */
const LOCK = { line: 0.32, claw: 0.36, grab: 0.34, maul: 0.55, batter: 0.5, gaze: 0.6 };
const BODY = 0.45, WHIP = { r: 1.15 }, CLAW = { r: 1.3, step: 5.5 }, GRAB = { r: 1.5, step: 6 }, MAUL = { r: 2.4, far: 11 }, BATTER = { r: 0.7, far: 12 }, POUNCE = { r: 2.2 }, SWEEP = { far: 10, speed: 13, over: 0.45 }, SPROUT = { every: 0.65, every2: 0.5, r: 1.6, tell: 0.9, hurt: 6, tall: 4, speed: 45 };

let sharedHud = null;

export function createPenitent({ air, world, ruin, fx, fire, scene, camera, walker: theirWalker, entities, player: you, heard, compile = null }) {
  /** What he strikes with, among all that is there: as the list of them takes harm, by his measure. */
  const deal = (h) => { h.amount *= MIGHT; return entities.harm(h); };
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('briar', { what, ...o });
  const clock = { value: 0 };
  void fire;

  // ---- his body: fetched, and stood up as Lize's is (lize-body.js) ----
  let body = null, prepared = false;
  const ready = loadBody({ air, url: './models/penitent.bin', face: null, held: null, scale: S, legs: 'skirt hair', outline: 0.0018, tune: { cape: { stiffness: 0.5, gravity: 1.0, drag: 0.5 }, skirt: { stiffness: 0.55, gravity: 0.85 }, hair: { stiffness: 0.6 } } }).then((made) => {
    body = made; body.ember = 0.12;
    scene.add(onlyShown(body.root));
    const shown = () => { if (phase === 'idle') { body.root.position.set(0, -500, 0); body.root.visible = false; } prepared = true; return body; };
    if (!compile) return shown();
    body.root.position.set(0, -500, 0); body.root.visible = true;
    return Promise.resolve(compile(body.root)).catch(() => {}).then(shown);
  }).catch((e) => { console.warn('The Penitent could not be made:', e); return null; });

  // ---- he, as an entity ----
  const me = { name: 'Ansel', faction: 'wild', alive: false, solid: true, radius: 0.45, height: TALL * S, pos: V(), status: createStatus(), takes: (h) => takes(h) };

  // ---- how things stand ----
  let phase = 'idle', held = 0, step = 0, t = 0, cool = 0, life = LIFE, lifeMax = LIFE, guard = 0, phase2 = false, rage = 0, fedN = 0;
  const caster = V(), spawn = V(), vel = V(), tmp = V(), tmp2 = V(), tmp3 = V(), fwd = V(), side = V();
  let yaw = 0, grounded = true, act = null, lastAct = '', idleFor = 0, sunk = 0, thickSeen = false;
  // (hung from his canes: how high just now, and whether he is)
  let floatH = 0, floating = false, hover = 0, hoverY = 0;
  const coolOf = {};
  let shake = 0, white = 0, lockK = false, hitK = 0, gone = 0, endFor = 0, dark = 0, darkWant = 0, emberK = 0.12, emberWant = 0.12;
  const view = { k: 0, eye: V(), target: V() };
  let viewWant = 0, viewT = 0, cineFov = 0, fovShown = 0, still = false, aloft = false;
  let gait = 0, feetAt = [[0.11, 0.02], [-0.11, -0.03]];
  const feet = [1, -1].map((k) => ({ k, at: V(), want: V() }));
  const P = { hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0.04, 1.1, 0.24], bend: [1, -0.6, 0.1] }, armR: { at: [-0.04, 1.1, 0.24], bend: [-1, -0.6, 0.1] } };
  const W = JSON.parse(JSON.stringify(P));
  const zero = () => ({ hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0, 0, 0], bend: [0, 0, 0] }, armR: { at: [0, 0, 0], bend: [0, 0, 0] } });
  let PV = zero(), snap = 9;
  const handAsk = { R: null, L: null }, palmR = V(), palmL = V(), dFwd = V(), dSide = V(), dDir = V();
  const cine = {};

  const fwdOf = (y, out) => out.set(Math.sin(y), 0, Math.cos(y));
  const leftOf = (y, out) => out.set(Math.cos(y), 0, -Math.sin(y));
  /** A point of his body, as he faces (m, as he stands), in the world. */
  const bodyAt = (x, y, z, out = V()) => { fwdOf(yaw, fwd); leftOf(yaw, side); return out.copy(me.pos).addScaledVector(side, x * S).addScaledVector(fwd, z * S).setY(me.pos.y + y * S); };
  const mid = (out = V()) => out.copy(me.pos).setY(me.pos.y + 1.2 * S);
  // ---- whom he is against: whoever plays; or another in the meadow, if it struck him lately and is nearer ----
  let foe = you, foeFor = 9, struckBy = null, struckAt = -99, clockT = 0;
  const tPos = () => foe.pos;
  const tMid = (out = V()) => out.copy(foe.pos).setY(foe.pos.y + (foe === you ? 1.0 : 0.5 * (foe.height ?? 2)));
  const tVel = (out) => (foe === you ? out.copy(theirWalker.vel) : out.set(0, 0, 0));
  const tYaw = () => (foe === you ? theirWalker.yaw : Math.atan2(me.pos.x - foe.pos.x, me.pos.z - foe.pos.z));
  const flatTo = (o) => Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
  const leadV = V();
  /** Where they will be in `secs`, if they go on as they are (`k`: how much of that is believed). */
  const lead = (secs, k = 0.8, out = V()) => { tMid(out); tVel(leadV); leadV.y *= 0.2; return out.addScaledVector(leadV, k * secs); };
  function chooseFoe(dt) {
    foeFor += dt;
    if (act || foeFor < 3) return;
    let best = you, bd = you.felled ? 1e9 : flatTo(you);
    for (const o of entities.list) {
      if (o === me || o === you || !o.alive || o.prey?.felled || !entities.hostile(me, o)) continue;
      const d = flatTo(o) * (struckBy === o && clockT - struckAt < 7 ? 0.35 : 1);
      if (d < bd && flatTo(o) < 80) { bd = d; best = o; }
    }
    if (best !== foe) { foe = best; foeFor = 0; }
  }

  // ---- what is shown over the view: his name and his life, the words ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #pn { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; color: #efe6d6; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease; text-shadow: 0 0.1vh 0.6vh rgba(8, 3, 3, 0.85); }
      #pn.on { opacity: 1; }
      #pn .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.9; }
      #pn .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(16, 8, 8, 0.6); box-shadow: 0 0 0 1px rgba(214, 190, 170, 0.35); }
      #pn .b i { position: absolute; inset: 0; transform-origin: left; }
      #pn .b .lag { background: rgba(110, 160, 90, 0.5); transition: transform 0.9s ease 0.35s; }
      #pn .b .now { background: linear-gradient(#e9dcc6, #a9977b); }
      #pn.two .b .now { background: linear-gradient(#ffb9bd, #c2182f 55%, #5c0a17); }
      #pn.two .b { height: 0.8vh; box-shadow: 0 0 0 1px rgba(255, 150, 160, 0.5), 0 0 1.2vh rgba(194, 24, 47, 0.5); }
      #pn.fed .b .now { filter: brightness(1.7); }
      #pn-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #efe6d6; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #pn-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.8s ease, transform 0.8s ease, letter-spacing 2.2s ease; }
      #pn-say span.in { opacity: 1; transform: none; }
      #pn-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; color: #f3c9c9; }
      #pn-say span.name.in { letter-spacing: 0.62em; }
      #pn-say span.boom { font-size: 4.6vh; letter-spacing: 0.16em; color: #f3c9c9; }
      #pn-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #efe6d6; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #pn-end.on { opacity: 1; }
      #pn-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #c2182f, transparent); transition: width 2.4s ease 0.3s; }
      #pn-end.on .r { width: min(52vw, 70vh); }
      #pn-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #pn-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      body.shot #pn, body.shot #pn-say, body.shot #pn-end, body.menued #pn, body.menued #pn-say { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'pn';
    box.innerHTML = `<div class="n">${HP_NAME}</div><div class="b"><i class="lag"></i><i class="now"></i></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'pn-say';
    const end = document.createElement('div'); end.id = 'pn-end';
    end.innerHTML = '<div class="r"></div><div class="w">The Penitent Absolved</div><div class="r"></div><div class="s">the briar is still</div>';
    document.body.append(box, sayEl, end);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag');
    let shownK = -1;
    return {
      show(on) { box.classList.toggle('on', on); },
      name(text) { box.querySelector('.n').textContent = text; },
      two(on) { box.classList.toggle('two', on); },
      fed(on) { box.classList.toggle('fed', on); },
      life(k) { if (Math.abs(k - shownK) < 0.002) return; shownK = k; now.style.transform = `scaleX(${k})`; lag.style.transform = `scaleX(${k})`; },
      words(lines, n, cls = []) {
        while (sayEl.children.length < lines.length) sayEl.appendChild(document.createElement('span'));
        while (sayEl.children.length > lines.length) sayEl.lastChild.remove();
        lines.forEach((l, i) => { const s = sayEl.children[i]; if (s.textContent !== l) s.textContent = l; s.className = (cls[i] ?? '') + (i < n ? ' in' : ''); });
      },
      quiet() { for (const s of sayEl.children) s.className = s.className.replace(' in', ''); },
      end(on) { end.classList.toggle('on', on); },
    };
  })();

  // ---- things that go off one after another ----
  const queue = [];
  const later = (at, fn) => queue.push({ at, fn });
  function queueFrame(dt) { for (let i = queue.length - 1; i >= 0; i--) { queue[i].at -= dt; if (queue[i].at <= 0) { const q = queue[i]; queue.splice(i, 1); q.fn(); } } }

  // ===================================================================================== petals, splinters, dust
  function petals(p, n, sp = 4, r = 0.3) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp * (0.3 + 0.7 * Math.random()); fx.spawn({ kind: 4, x: p.x + rnd(r), y: p.y + rnd(r), z: p.z + rnd(r), vx: Math.cos(a) * s, vy: 0.5 + Math.random() * sp * 0.7, vz: Math.sin(a) * s, life: 1.1 + 1.3 * Math.random(), size: [0.1, 0.07], colour: i % 3 ? ROSE : BLOOD, alpha: 0.95, grav: -2.6, drag: 1.6 }); }
  }
  function splinters(p, n, sp = 8) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random(), s = sp * (0.4 + 0.6 * Math.random()); fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: u * s + 2, vz: Math.sin(a) * s, life: 0.3 + 0.4 * Math.random(), size: [0.06, 0.03], colour: i % 2 ? ROSE : [1.2, 0.5, 0.4], grav: -14, drag: 0.8 }); }
  }
  function dust(p, n, r) {
    const g = ground(p.x, p.z);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random(), s = 2.5 + 3.5 * Math.random(); fx.spawn({ kind: 2, x: p.x + Math.cos(a) * r * 0.4, y: g + 0.25, z: p.z + Math.sin(a) * r * 0.4, vx: Math.cos(a) * s, vy: 0.6 + Math.random(), vz: Math.sin(a) * s, life: 1 + Math.random(), size: [0.6 + 0.3 * r, 1.5 + r], colour: DUST, alpha: 0.3, drag: 2 }); }
  }
  // ---- the instant held, in his colours (drawn by the page: main.js reads `frame`) ----
  const held3 = { at: V(), k: 0, flip: 1, left: 0, pal: FRAME_PAL, dir: null };
  // (against another, and far from whoever plays, it is not theirs to see: the picture is left as it is)
  // (`dir`: the way the blow went, if it is a blow: the lines of the instant are drawn that way, and to that side
  // only (page.js). What only bursts, where he gathers himself or the briar comes out of him, is given none: its
  // lines go out every way, as they did.)
  // (`wide`: how much ground it took, 0 a thrust to 1 all about: its figure's mane opens by it)
  const instant = (at, long, k = 1, dir = null, wide = 0.3) => { if (foe !== you) { k *= clamp(1.5 - camera.position.distanceTo(at) / 36, 0, 1); if (k < 0.2) return; } held3.dir = dir; held3.wide = wide; held3.at.copy(at); held3.left = Math.max(held3.left, long); held3.k = k; held3.flip = (held3.flip > 0 ? -1 : 1) * (1 + Math.floor(Math.random() * 6)); };

  // ---- marks on the ground, before something comes down on it or up out of it: a round of it, or a ring; thorns drawn
  // round its edge, turning. While what it tells of still goes with them it is red, and goes with them; settled, it
  // stays where it is and its rim burns white: from then, to be out of it is to be missed ----
  const markMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uIn: { value: 0 }, uLock: { value: 0 }, uT: clock },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uIn; uniform float uLock; uniform float uT; varying vec2 vP;
      void main() {
        float r = length(vP); if (r > 1.04 || r < uIn - 0.04) discard;
        float a = atan(vP.y, vP.x), w = 1.0 - uIn, q = (r - uIn) / max(w, 1e-3), wd = 0.035 + 0.03 * uLock;
        float rim = smoothstep(wd, 0.0, abs(r - 1.0)) + smoothstep(wd, 0.0, abs(r - uIn)) * step(0.01, uIn);
        // (thorns standing in from its rim, and out from its inner one)
        float n = floor(26.0 * mix(1.0, 2.2, uIn)), u = abs(fract(a / 6.2832 * n + uT * 0.06) - 0.5) * 2.0;
        float th = step(u, (1.0 - q) * 0.9) * step(0.62, q) + step(u, q * 0.9) * step(q, 0.38) * step(0.01, uIn);
        float fill = (1.0 - smoothstep(uK - 0.12, uK, q * 0.999)) * 0.3;
        float al = (rim * (1.0 + 1.6 * uLock) + th * 0.7 + fill * (1.0 + 0.7 * uLock)) * (0.6 + 0.4 * sin(uT * (9.0 + 24.0 * uK))) * (0.35 + 0.65 * max(uK, uLock));
        gl_FragColor = vec4(mix(vec3(1.0, 0.1, 0.16), vec3(1.0, 0.84, 0.8), uLock * clamp(rim, 0.0, 1.0)) * al * 1.5, 1.0);
      }`,
  });
  // (They are not drawn: whoever plays asked that the fight be left clear of them, his and every other's. Each is
  // laid and settled all the same, and what it tells of comes where and when it would have; only the drawing of it
  // is left out. ?marks in the address draws them again, for looking at what he does.)
  const SHOWN = (() => { try { return new URLSearchParams(location.search).has('marks'); } catch { return false; } })();
  const marks = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, t: 0, life: 1, r: 1, inner: 0, threat: null, set: false, lockK: 0 }; });
  /**
   * A mark at p, r (m) to its rim, there for `life` (s); `inner`: a ring, its inner edge so far from its middle (m).
   * `threat` (for the tools): what it tells of: 'disc', whoever is within it when its time is up is struck; 'ring',
   * whoever is between its edges.
   */
  let markN = 0;
  function mark(p, r, life, inner = 0, threat = null) {
    const k = marks.find((x) => !x.on) ?? marks[0];
    k.on = true; k.id = ++markN; k.t = 0; k.life = life; k.r = r; k.inner = inner; k.threat = threat; k.set = false; k.lockK = 0; k.setFor = 0;
    k.m.position.set(p.x, ground(p.x, p.z) + 0.14, p.z); k.m.scale.setScalar(r); k.m.material.uniforms.uIn.value = inner / r; k.m.material.uniforms.uLock.value = 0; k.m.visible = SHOWN;
    return { k, id: k.id };
  }
  /** (what is had of a mark is a hold on it: no good once the mark is done, and has been made again for something else) */
  const markOf = (h) => (h && h.k.on && h.k.id === h.id ? h.k : null);
  /** A mark goes where it is told, while what it tells of still follows them; and is made so wide. */
  const moveMark = (h, q) => { const k = markOf(h); if (k) k.m.position.set(q.x, ground(q.x, q.z) + 0.14, q.z); };
  const sizeMark = (h, r, inner = 0) => { const k = markOf(h); if (k) { k.r = r; k.inner = inner; k.m.scale.setScalar(r); k.m.material.uniforms.uIn.value = inner / r; } };
  /** What a mark tells of is settled: it stays where it is, and burns white. `left`: how long until it comes (s), if that is not what it was made for. */
  const lockMark = (h, left = null) => { const k = markOf(h); if (k && !k.set) { k.set = true; if (left !== null) k.life = k.t + left; } return h; };
  /** A mark put out before its time (what it told of is not coming). */
  const offMark = (h) => { const k = markOf(h); if (k) { k.on = false; k.m.visible = false; } };
  function marksFrame(dt) { for (const k of marks) { if (!k.on) continue; k.t += dt; k.lockK = k.set ? Math.min(1, k.lockK + dt * 12) : 0; k.setFor = k.set ? k.setFor + dt : 0; k.m.material.uniforms.uK.value = clamp(k.t / k.life, 0, 1); k.m.material.uniforms.uLock.value = k.lockK; if (k.t >= k.life + 0.08) { k.on = false; k.m.visible = false; } } }

  /** (for the tools: which of his blows last reached whoever plays) */
  let lastBlow = '';
  const told = (name, hit) => { if (hit.includes(you)) lastBlow = name; return hit; };

  // ===================================================================================== thorns out of the ground
  // Each a spike of black cane, pale at its point: up in an instant, there a while, and drawn back down. One mesh draws them all.
  const spikes = (() => {
    const MAX = 900, list = [];
    const geo = new THREE.ConeGeometry(1, 1, 5, 3, true).translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 vN; varying float vY; varying vec3 vW; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vY = position.y; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform vec3 uSun; varying vec3 vN; varying float vY; varying vec3 vW;
        void main() {
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.5);
          vec3 c = mix(vec3(0.05, 0.034, 0.028), vec3(0.42, 0.29, 0.19), smoothstep(0.45, 1.0, vY)) * (0.45 + 0.85 * smoothstep(-0.1, 0.25, l));
          c += vec3(0.5, 0.06, 0.08) * f * 0.5 + vec3(0.6, 0.04, 0.07) * (1.0 - smoothstep(0.0, 0.18, vY)) * 0.6;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
    const m4 = new THREE.Matrix4(), sc = V(), lean = V();
    return {
      list,
      /** One spike at p, leaning the way `d` (not a unit: how far over), `h` high, there for `stay` (s). */
      add(p, d, h, stay = 0.9, rise = 0.09) { if (list.length >= MAX) list.shift(); list.push({ p: p.clone(), q: new THREE.Quaternion().setFromUnitVectors(UP, lean.set(d.x, 1, d.z).normalize()), h, w: h * 0.1 + 0.03, t: 0, rise, stay, sink: 0.5 }); },
      clear() { list.length = 0; mesh.count = 0; },
      frame(dt) {
        let n = 0;
        for (let i = list.length - 1; i >= 0; i--) {
          const s = list[i]; s.t += dt;
          const k = s.t < s.rise ? 1 - (1 - s.t / s.rise) ** 3 : s.t < s.rise + s.stay ? 1 : 1 - (s.t - s.rise - s.stay) / s.sink;
          if (k <= 0) { list.splice(i, 1); continue; }
          m4.compose(s.p, s.q, sc.set(s.w, s.h * k, s.w)); mesh.setMatrixAt(n++, m4);
        }
        mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
      },
    };
  })();
  /** The ground breaks at p, `r` (m) wide, and thorns stand out of it: whoever is on it is struck and thrown up. */
  function erupt(p, r, { n = 8, h = 2, stay = 0.9, hurt = 0, push = 0, lift = 0, power = 0.4, quiet = false, big = false } = {}) {
    const g = ground(p.x, p.z), c = tmp.set(p.x, g, p.z).clone();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random(), rr = r * Math.sqrt(Math.random()) * 0.85, x = c.x + Math.cos(a) * rr, z = c.z + Math.sin(a) * rr, k = rr / Math.max(r, 0.1);
      spikes.add(V(x, ground(x, z) - 0.15, z), V(Math.cos(a) * (0.12 + 0.55 * k), 0, Math.sin(a) * (0.12 + 0.55 * k)), h * (1.15 - 0.6 * k) * (0.7 + 0.5 * Math.random()), stay * (0.8 + 0.4 * Math.random()));
    }
    dust(c, Math.round(4 + 3 * r), r); petals(V(c.x, g + 0.5, c.z), Math.round(5 + 4 * r), 3 + r, r * 0.5); splinters(V(c.x, g + 0.3, c.z), Math.round(4 + 3 * r), 6 + 2 * r);
    if (power > 0 && ruin) blastOwn(V(c.x, g + 0.6, c.z), r * 0.9, power);
    if (r >= 1.6 && world.digs && g > world.water) world.dig(c.x, c.z, r * 0.45, r * 0.14);
    if (hurt > 0 || push > 0) deal({ kind: 'blow', phenomenon: 'thicket', at: V(c.x, g + 0.8, c.z), r: r * 1.1, amount: hurt, push, lift, from: me, falloff: true });
    const near = Math.max(0, 1 - camera.position.distanceTo(c) / (20 + 8 * r));
    shake = Math.max(shake, (0.18 + 0.24 * r) * near);
    if (big) white = Math.max(white, 0.25 * near);
    if (!quiet) say('erupt', { p: c, big: Math.min(1.5, r / 2.6) });
  }
  /** A ring of it comes up, `R` (m) from C: whoever stands in it, on the ground or near it, is struck and thrown up. */
  function ringUp(C, R, band, { h = 2.6, stay = 1.6, hurt = 22, lift = 9 } = {}) {
    const n = Math.round((TAU * R) / 0.85);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + rnd(0.04), rr = R + rnd(band * 0.7), x = C.x + Math.cos(a) * rr, z = C.z + Math.sin(a) * rr, out = (rr - R) / band;
      if (world.ground(x, z) < world.water) continue;
      spikes.add(V(x, ground(x, z) - 0.15, z), V(Math.cos(a) * out * 0.5, 0, Math.sin(a) * out * 0.5), h * (0.6 + 0.6 * Math.random()), stay * (0.8 + 0.4 * Math.random()));
      if (i % 3 === 0) { petals(V(x, ground(x, z) + 0.8, z), 2, 3, 0.3); if (i % 6 === 0) dust(V(x, 0, z), 2, 1.2); }
    }
    for (const o of entities.list) {
      if (o === me || !o.alive || !entities.hostile(me, o)) continue;
      const d = Math.hypot(o.pos.x - C.x, o.pos.z - C.z);
      if (Math.abs(d - R) < band + (o.radius ?? 0.4) && o.pos.y - ground(o.pos.x, o.pos.z) < 2.0) o.takes({ kind: 'blow', phenomenon: 'thicket', amount: hurt * MIGHT, at: C, dir: V(o.pos.x - C.x, 0, o.pos.z - C.z).normalize(), push: 7, lift, from: me });
    }
    if (ruin) for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; const p = V(C.x + Math.cos(a) * R, 0, C.z + Math.sin(a) * R); p.y = ground(p.x, p.z) + 0.8; if (ruin.touches(p, 1.5)) blastOwn(p, 2.2, 0.6); }
    const near = Math.max(0, 1 - Math.max(0, camera.position.distanceTo(C) - R) / 26);
    shake = Math.max(shake, 0.55 * near); say('erupt', { p: C.clone(), big: 1 });
  }

  // ===================================================================================== the briar
  // Each cane is a line of points from where it leaves his back to its end: thrown about as a rope is, kept its length,
  // drawn toward the shape that is wanted of it (out of him the way its stump points, and round to where its end is
  // wanted), slowly when it only hangs there, at once when it is thrown. It is drawn as it lies: a cane, tapering,
  // thorns along it, roses on it (one more for each time he has fed). Each has work of its own, whatever he is doing.
  const SEG = 30, RAD = 7, TH = 18, RS = 3, NC = 10, VERTS = (SEG + 1) * RAD + TH * 4;
  const caneMat = () => new THREE.ShaderMaterial({
    uniforms: { uSun: air.uniforms.uSun, uT: clock, uGlow: { value: 0 } }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec3 aCol; attribute float aGlow; varying vec3 vN; varying vec3 vW; varying vec3 vCol; varying float vGlow; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vN = normal; vW = w.xyz; vCol = aCol; vGlow = aGlow; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; uniform float uGlow; varying vec3 vN; varying vec3 vW; varying vec3 vCol; varying float vGlow;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec3 v = normalize(cameraPosition - vW); float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, v)), 2.5);
        vec3 c = vCol * (0.5 + 0.95 * smoothstep(-0.05, 0.22, l)) + vec3(0.3, 0.24, 0.2) * f * 0.3;
        // (its roses alight; and all of it lit along its edges when it is about to be thrown)
        c += vec3(2.6, 0.22, 0.3) * vGlow * (0.12 + uGlow * (0.85 + 0.15 * sin(uT * 11.0)));
        c += vec3(1.7, 0.1, 0.16) * uGlow * f * 0.75;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const canes = Array.from({ length: NC }, (_, i) => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(VERTS * 3), nor = new Float32Array(VERTS * 3), col = new Float32Array(VERTS * 3), glo = new Float32Array(VERTS), idx = [];
    for (let s = 0; s < SEG; s++) for (let r = 0; r < RAD; r++) { const a = s * RAD + r, b = s * RAD + ((r + 1) % RAD), c = a + RAD, d = b + RAD; idx.push(a, c, b, b, c, d); }
    const t0 = (SEG + 1) * RAD;
    for (let k = 0; k < TH; k++) { const o = t0 + k * 4; idx.push(o, o + 1, o + 3, o + 1, o + 2, o + 3, o + 2, o, o + 3); }
    for (let v = 0; v < VERTS; v++) {
      const thorn = v >= t0, tip = thorn && (v - t0) % 4 === 3, u = v < t0 ? Math.floor(v / RAD) / SEG : 0;
      col.set(tip ? [0.36, 0.25, 0.16] : [0.04 + 0.03 * u, 0.028 + 0.02 * u, 0.022 + 0.012 * u], v * 3); glo[v] = 0;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glo, 1)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, caneMat()); mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = true; scene.add(mesh);
    return { i, mesh, pos, nor, p: Array.from({ length: SEG + 1 }, () => V()), q: Array.from({ length: SEG + 1 }, () => V()), root: V(), way: V(), tip: V(), bow: V(), rate: 3, straight: 0, curl: 0, bind: null, club: 0, foot: V(), stepT: 0, len: 2.6, lenWant: 2.6, shown: 0, shownWant: 0, glow: 0, glowWant: 0, under: false, job: null, fresh: true, thick: 1 };
  });
  // (a rose: its heart shut, five petals close about it, eight laid back; it opens along its own y)
  const roses = (() => {
    const pos = [], nor = [], col = [], idx = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = V(), n = V();
    const add = (g, mat, c) => { const o = pos.length / 3, P2 = g.attributes.position, N2 = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(mat); for (let i = 0; i < P2.count; i++) { v.fromBufferAttribute(P2, i).applyMatrix4(mat); n.fromBufferAttribute(N2, i).applyMatrix3(nm).normalize(); pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c[0] * (0.75 + 0.5 * Math.random()), c[1], c[2]); } for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i)); };
    const petal = new THREE.SphereGeometry(1, 7, 5), heart = new THREE.SphereGeometry(1, 7, 6);
    add(heart, m.compose(V(0, 0.34, 0), q.identity(), V(0.2, 0.3, 0.2)), [0.42, 0.015, 0.05]);
    for (const [k, out, lift, tilt, size, c] of [[5, 0.2, 0.3, 1.15, 0.26, [0.62, 0.03, 0.08]], [8, 0.42, 0.14, 0.62, 0.34, [0.78, 0.05, 0.11]], [9, 0.62, 0.02, 0.2, 0.36, [0.6, 0.03, 0.08]]]) for (let j = 0; j < k; j++) {
      const a = (j / k) * TAU + out * 5; q.setFromEuler(e.set(0, -a, tilt, 'YXZ'));
      add(petal, m.compose(V(Math.cos(a) * out, lift, Math.sin(a) * out), q, V(size, 0.07, size * 0.8)), c);
    }
    // (and the green under it)
    for (let j = 0; j < 5; j++) { const a = (j / 5) * TAU; q.setFromEuler(e.set(0, -a, -0.25, 'YXZ')); add(petal, m.compose(V(Math.cos(a) * 0.5, -0.06, Math.sin(a) * 0.5), q, V(0.42, 0.03, 0.14)), [0.05, 0.12, 0.04]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun, uT: clock, uGlow: { value: 0 } }, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 aCol; varying vec3 vN; varying vec3 vW; varying vec3 vCol; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vW = w.xyz; vCol = aCol; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; uniform float uGlow; varying vec3 vN; varying vec3 vW; varying vec3 vCol;
        void main() {
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.0), red = step(vCol.g * 3.0, vCol.r);
          vec3 c = vCol * (0.55 + 0.9 * smoothstep(-0.1, 0.3, l)) + vCol * f * 0.6;
          c += vec3(2.4, 0.2, 0.3) * red * uGlow * (0.55 + 0.45 * f) * (0.85 + 0.15 * sin(uT * 7.0 + vW.x * 3.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.InstancedMesh(g, mat, 10 * 3); mesh.frustumCulled = false; mesh.castShadow = true; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.visible = false; scene.add(mesh);
    return mesh;
  })();
  const roseM = new THREE.Matrix4();
  let canesN = 4, thick = 1, thickWant = 1;
  const cT = V(), cU = V(), cV = V(), cD = V(), cB = V(), cC = V(), cW = V(), cA = V();
  /** Where a cane leaves him, and the way it points there, in the world. */
  function caneRoot(c) {
    const r = ROOTS[c.i], chest = body.bones.Chest, rest = body.rest.Chest;
    c.root.set(r.at[0] - rest.x, r.at[1] - rest.y, r.at[2] - rest.z).applyMatrix4(chest.matrixWorld);
    c.way.set(r.way[0], r.way[1], r.way[2]).transformDirection(chest.matrixWorld);
  }
  function caneStep(c, dt) {
    caneRoot(c);
    c.shown += (c.shownWant - c.shown) * Math.min(1, dt * 3.2); c.len += (c.lenWant - c.len) * Math.min(1, dt * (c.rate > 30 ? 60 : 16)); c.glow += (c.glowWant - c.glow) * Math.min(1, dt * (c.glowWant > c.glow ? 14 : 5));
    c.mesh.visible = c.shown > 0.02 && body.root.visible && gone < 0.5;
    c.mesh.material.uniforms.uGlow.value = Math.max(c.glow, emberK * 0.5);
    if (!c.mesh.visible) { c.fresh = true; for (let k = 0; k < RS; k++) roses.setMatrixAt(c.i * RS + k, roseM.makeScale(0, 0, 0)); roses.instanceMatrix.needsUpdate = true; return; }
    const L = c.len * c.shown, seg = L / SEG, pts = c.p, prev = c.q;
    const ctrl = cC.copy(c.root).addScaledVector(c.way, L * 0.5).lerp(cB.copy(c.root).lerp(c.tip, 0.4), c.straight).add(c.bow);
    const bez = (u, out) => out.copy(c.root).multiplyScalar((1 - u) * (1 - u)).addScaledVector(ctrl, 2 * u * (1 - u)).addScaledVector(c.tip, u * u);
    if (c.fresh || pts[0].distanceTo(c.root) > 6) { for (let k = 0; k <= SEG; k++) { bez(k / SEG, pts[k]); prev[k].copy(pts[k]); } c.fresh = false; }
    const damp = Math.pow(0.84, dt * 60), pull = Math.min(1, dt * c.rate);
    // (bound with others into one: each goes round the line of it, so that they lie twisted together)
    if (c.bind) { cT.copy(c.tip).sub(c.root).normalize(); cU.crossVectors(cT, Math.abs(cT.y) < 0.9 ? UP : cA.set(1, 0, 0)).normalize(); cV.crossVectors(cT, cU); }
    pts[0].copy(c.root); prev[0].copy(c.root);
    for (let k = 1; k <= SEG; k++) {
      const p = pts[k], u = k / SEG;
      cD.copy(p).sub(prev[k]).multiplyScalar(damp); prev[k].copy(p);
      p.add(cD); p.y -= 5 * dt * dt * (1 - Math.min(1, c.rate / 12));
      // (it is never quite still)
      p.x += Math.sin(clock.value * 1.7 + c.i * 2.1 + u * 4) * 0.0025 * u; p.y += Math.cos(clock.value * 1.3 + c.i + u * 5) * 0.002 * u;
      bez(u, cB);
      if (c.curl > 0.001) { const w = Math.sin(u * Math.PI * 1.6 + c.i * 1.3 + clock.value * 0.5) * c.curl * u * (1 - 0.6 * u) * L; cB.x += Math.cos(c.i * 2.4) * w; cB.y += 0.5 * w * Math.sin(c.i * 1.7 + 1); cB.z += Math.sin(c.i * 2.4) * w; }
      if (c.bind) { const ph = (c.bind.k / c.bind.n) * TAU + u * 11, rr = 0.075 * thick * c.thick * smooth(u, 0.12, 0.3) * (1 + 0.9 * c.club * smooth(u, 0.5, 0.85)); cB.addScaledVector(cU, Math.cos(ph) * rr).addScaledVector(cV, Math.sin(ph) * rr); }
      p.lerp(cB, pull * (0.35 + 0.65 * u));
    }
    for (let it = 0; it < 2; it++) for (let k = 1; k <= SEG; k++) { cD.copy(pts[k]).sub(pts[k - 1]); const l = cD.length() || 1e-4; pts[k].copy(pts[k - 1]).addScaledVector(cD, seg / l); }
    if (!c.under) for (let k = 3; k <= SEG; k++) { const g = ground(pts[k].x, pts[k].z) + 0.05; if (pts[k].y < g) pts[k].y = g; }
    // ---- drawn ----
    const pos = c.pos, nor = c.nor, sz = thick * c.thick * Math.sqrt(c.shown) * (1 + Math.max(0, L - 3) * 0.085);
    cT.copy(pts[1]).sub(pts[0]).normalize(); cU.crossVectors(cT, Math.abs(cT.y) < 0.9 ? UP : fwd.set(1, 0, 0)).normalize();
    let o = 0; const frames = c.frames ??= Array.from({ length: SEG + 1 }, () => ({ t: V(), u: V(), v: V(), r: 0 }));
    for (let k = 0; k <= SEG; k++) {
      cT.copy(pts[Math.min(SEG, k + 1)]).sub(pts[Math.max(0, k - 1)]).normalize();
      cU.addScaledVector(cT, -cU.dot(cT)).normalize(); cV.crossVectors(cT, cU);
      const u = k / SEG, r = (k === SEG ? 0.004 + 0.03 * c.club * sz : sz * lerp(0.058, 0.014, Math.pow(u, 0.8))) * (1 + 1.5 * c.club * smooth(u, 0.5, 0.86));
      const f = frames[k]; f.t.copy(cT); f.u.copy(cU); f.v.copy(cV); f.r = r;
      for (let j = 0; j < RAD; j++) {
        const a = (j / RAD) * TAU, cx = Math.cos(a), sx = Math.sin(a), nx = cU.x * cx + cV.x * sx, ny = cU.y * cx + cV.y * sx, nz = cU.z * cx + cV.z * sx;
        pos[o] = pts[k].x + nx * r; pos[o + 1] = pts[k].y + ny * r; pos[o + 2] = pts[k].z + nz * r; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; o += 3;
      }
    }
    const put = (x, y, z, nx, ny, nz) => { pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; o += 3; };
    for (let k = 0; k < TH; k++) {
      const at = 1 + Math.floor((k * (SEG - 2)) / TH), f = frames[at], p = pts[at], a = k * 2.4 + c.i, r = f.r, Ln = (0.05 + r * 1.5) * Math.sqrt(c.shown);
      cD.copy(f.u).multiplyScalar(Math.cos(a)).addScaledVector(f.v, Math.sin(a));
      for (const da of [-0.7, 0.7]) { cA.copy(f.u).multiplyScalar(Math.cos(a + da)).addScaledVector(f.v, Math.sin(a + da)); put(p.x + cA.x * r, p.y + cA.y * r, p.z + cA.z * r, cD.x, cD.y, cD.z); }
      put(p.x + cD.x * r * 0.8 + f.t.x * r * 1.8, p.y + cD.y * r * 0.8 + f.t.y * r * 1.8, p.z + cD.z * r * 0.8 + f.t.z * r * 1.8, cD.x, cD.y, cD.z);
      put(p.x + cD.x * (r + Ln) + f.t.x * Ln * 0.4, p.y + cD.y * (r + Ln) + f.t.y * Ln * 0.4, p.z + cD.z * (r + Ln) + f.t.z * Ln * 0.4, cD.x, cD.y, cD.z);
    }
    // (its roses: one, and one more for each time he has fed; each set on it where it lies, facing out from it)
    for (let k = 0; k < RS; k++) {
      const at = Math.round(SEG * [0.36, 0.62, 0.84][k]), f = frames[at], p = pts[at], a = k * 2.1 + c.i * 0.7, open = k < Math.min(RS, 1 + fedN) ? 1 : 0, rs = (0.15 - 0.02 * k) * open * Math.sqrt(c.shown) * (phase2 ? 1.25 : 1) * (c.mesh.visible ? 1 : 0);
      cD.copy(f.u).multiplyScalar(Math.cos(a)).addScaledVector(f.v, Math.sin(a)); cW.crossVectors(f.t, cD);
      roseM.makeBasis(cW, cD, f.t).scale(cA.set(rs, rs, rs)).setPosition(p.x + cD.x * f.r, p.y + cD.y * f.r, p.z + cD.z * f.r);
      roses.setMatrixAt(c.i * RS + k, roseM);
    }
    roses.instanceMatrix.needsUpdate = true;
    c.mesh.geometry.attributes.position.needsUpdate = true; c.mesh.geometry.attributes.normal.needsUpdate = true;
  }
  const tipOf = (c, out = V()) => out.copy(c.p[SEG]);
  /** A cane that has nothing to do (of those he has), the ones named first if they are free. */
  function freeCane(first = []) {
    for (const i of first) if (i < Math.min(canesN, ARMS) && !canes[i].job && canes[i].shown > 0.7) return canes[i];
    const order = Array.from({ length: Math.min(canesN, ARMS) }, (_, i) => i).sort(() => Math.random() - 0.5);
    for (const i of order) if (!canes[i].job && canes[i].shown > 0.7) return canes[i];
    return null;
  }
  /**
   * A cane is thrown at somewhere like a whip: drawn back over his shoulder, alight (`tell`, s); then all of its length
   * at once. `target`: a place, or what gives one. Where it will crack is marked on the ground from the first, a round:
   * the mark goes with them until `LOCK.line` before it is thrown, and then stays; and what is struck is whoever is
   * within that round.
   */
  function whip(c, target, { tell = 0.55, hurt = 10, push = 9, lift = 3, harmless = false, quiet = false, onLand = null } = {}) {
    if (!c) return false;
    c.job = { kind: 'whip', t: 0, tell: harmless ? tell : Math.max(tell, LOCK.line + 0.12), target, at: V(), end: V(), mk: null, hurt, push, lift, harmless, quiet, onLand, hits: new Set(), cracked: false, struck: false, sideK: c.i % 2 ? -1 : 1 };
    return true;
  }
  /** A cane goes into the ground at his feet, and comes up where a mark is drawn, `tell` (s) after. */
  function spear(c, at, { tell = 0.8, r = 2.0, hurt = 15 } = {}) {
    if (!c) return false;
    // (it comes up not under them but before him, a few paces toward them: and from there it goes after them)
    const to = cD.copy(at).sub(me.pos).setY(0), far = to.length() || 1, out = Math.min(5, far * 0.5), from = V(me.pos.x + (to.x / far) * out + rnd(1.2), 0, me.pos.z + (to.z / far) * out + rnd(1.2));
    from.y = ground(from.x, from.z);
    c.job = { kind: 'spear', t: 0, tell, at: from, r, hurt, done: false };
    mark(from, 2.1, tell);
    return true;
  }
  function caneJob(c, dt) {
    const j = c.job;
    if (j?.kind === 'held') { j.t += dt; return; }                                              // (what he is doing has it, and has said how it lies)
    c.under = false; c.bow.set(0, 0, 0); c.thick = 1; c.straight = 0; c.curl = 0; c.bind = null; c.club = 0;
    if (!j && c.i >= ARMS && floatH > 0.3 && phase === 'fight') { stilt(c, dt); return; }
    if (!j) {
      // (held as it is held: the upper canes arched over him toward them, the lower out and low, all of them breathing)
      // (Never where it was a moment ago: each wanders about its place, slowly, no two alike; follows him late when he
      // moves; bows and curls as it goes; and keeps its point toward them, the nearer they are the more, as a thing
      // that watches. With the briar out as it will, they are restless.)
      const I = IDLE[c.i], tt = clock.value, br = Math.sin(tt * 1.15 + c.i * 1.9), k2 = phase2 ? 1.2 : 1, rest = phase2 ? 1.5 : 1;
      const wx = (Math.sin(tt * 0.61 + c.i * 2.3) + 0.5 * Math.sin(tt * 1.37 + c.i)) * 0.3 * rest, wy = (Math.sin(tt * 0.83 + c.i * 1.1) + 0.4 * Math.sin(tt * 1.9 + c.i * 0.7)) * 0.22 * rest, wz = (Math.cos(tt * 0.53 + c.i * 1.7) + 0.5 * Math.sin(tt * 1.13 + c.i * 2.9)) * 0.28 * rest;
      bodyAt(I[0] * k2 + wx, I[1] * (phase2 ? 1.1 : 1) + 0.14 * br + wy - sunk, I[2] * k2 + wz, c.tip);
      if (phase === 'fight') { const T2 = tMid(cA), dx = T2.x - c.tip.x, dy = T2.y - c.tip.y, dz = T2.z - c.tip.z, far = Math.hypot(dx, dy, dz) || 1, reach = (c.i < ARMS ? 0.95 : 0.4) * (1 - smooth(far, 5, 22)) * (0.75 + 0.25 * Math.sin(tt * 0.9 + c.i * 1.3)); c.tip.x += (dx / far) * reach; c.tip.y += (dy / far) * reach * 0.6; c.tip.z += (dz / far) * reach; }
      c.rate = 2.6; c.lenWant = (phase2 ? 4.3 : 3.5) + 0.25 * br; c.glowWant = 0; c.bow.set(0.25 * Math.sin(tt * 0.7 + c.i), 0.7 + 0.2 * Math.cos(tt * 0.5 + c.i * 2), 0.25 * Math.cos(tt * 0.6 + c.i * 1.4)); c.curl = 0.2 + 0.08 * Math.sin(tt * 0.4 + c.i * 2.2);
      return;
    }
    j.t += dt;
    if (j.kind === 'whip') {
      const lock = j.harmless ? 0.07 : LOCK.line, set = j.t >= j.tell - lock;
      if (!set || j.at.lengthSq() === 0) j.at.copy(typeof j.target === 'function' ? j.target() : j.target);
      const dir = cD.copy(j.at).sub(c.root).setY(0); const far = dir.length() || 1; dir.multiplyScalar(1 / far); leftOf(Math.atan2(dir.x, dir.z), cW);
      // (where its end will be: at what it is thrown at, and a little past; and the round that is marked there)
      j.end.copy(j.at).addScaledVector(dir, j.harmless ? 1.3 : 0.4); j.end.y = Math.max(ground(j.end.x, j.end.z) + 0.25, j.at.y - 0.3);
      if (!j.harmless) { j.mk ??= mark(j.at, WHIP.r, j.tell + 0.08, 0, 'disc'); if (set) lockMark(j.mk); else moveMark(j.mk, j.at); }
      if (j.t < j.tell) {
        const k = j.t / j.tell;
        c.tip.copy(c.root).addScaledVector(dir, -1.5 - 0.6 * k).addScaledVector(cW, j.sideK * 1.5).setY(c.root.y + 1.5 + 0.9 * k);
        c.rate = 10; c.lenWant = 3.6; c.glowWant = 0.35 + 0.65 * k; c.bow.set(0, 1.2, 0);
      } else if (j.t < j.tell + 0.4) {
        const s = j.t - j.tell, out = s < 0.2;
        c.tip.copy(j.end);
        c.straight = 1; c.rate = out ? 40 : 9; c.lenWant = c.root.distanceTo(c.tip) * 1.08 + 0.3; c.glowWant = out ? 1 : 0.2; c.bow.addScaledVector(cW, j.sideK * far * 0.16).setY(far * 0.1); c.thick = 1.1;
        if (!j.harmless && !j.struck && s >= 0.08) {
          // (what is struck is whoever is within the round that was marked)
          j.struck = true;
          const hit = told('whip', deal({ kind: 'blow', phenomenon: 'briar', at: V(j.at.x, ground(j.at.x, j.at.z) + 1, j.at.z), r: WHIP.r - BODY, amount: j.hurt, dir: dir.clone(), push: j.push, lift: j.lift, from: me, falloff: false, exclude: j.hits }));
          for (const o of hit) { j.hits.add(o); const p = o.pos.clone().setY(o.pos.y + 1); petals(p, 8, 5, 0.3); splinters(p, 6, 8); shake = Math.max(shake, o === you ? 0.4 : 0.15); say('hit', { p }); }
        }
        if (!j.cracked && s > 0.1) {
          j.cracked = true; const p = tipOf(c);
          petals(p, 5, 4, 0.2); if (!j.quiet) say('lash', { p: p.clone(), big: 0.6 });
          if (p.y - ground(p.x, p.z) < 0.7) { dust(p, 3, 1); if (ruin?.touches(p, 0.8)) blastOwn(p.clone(), 1.5, 0.5); }
          j.onLand?.(p);
        }
      } else c.job = null;
      return;
    }
    if (j.kind === 'spear') {
      const gone2 = j.t > 0.22;
      bodyAt(c.i % 2 ? -0.9 : 0.9, gone2 ? -1.4 : 0.1, 1.0, c.tip); c.under = gone2; c.rate = 18; c.lenWant = 3.6; c.glowWant = j.done ? 0 : 0.5 + 0.5 * (j.t / j.tell); c.bow.set(0, 0.9, 0);
      if (gone2 && !j.dug) { j.dug = true; const p = bodyAt(c.i % 2 ? -0.9 : 0.9, 0, 1.0); p.y = ground(p.x, p.z); dust(p, 4, 1); say('dig', { p }); }
      if (!j.done && j.t >= j.tell) { j.done = true; vineUp(j.at, { tell: 0, told: true, hurt: j.hurt }); }
      if (j.t > j.tell + 0.3) c.job = null;
    }
  }
  /** A cane that is a leg to him: its end set in the ground out from under him; when he has gone too far from it, it is lifted and set down again further on. */
  function stilt(c, dt) {
    const k = c.i - ARMS, sx = k % 2 ? -1 : 1, sz2 = k < 2 ? 1 : -1, sp = Math.hypot(vel.x, vel.z);
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const ix = me.pos.x + side.x * sx * 2.0 + fwd.x * sz2 * 1.6 + vel.x * 0.2, iz = me.pos.z + side.z * sx * 2.0 + fwd.z * sz2 * 1.6 + vel.z * 0.2;
    c.stepT = Math.max(0, c.stepT - dt);
    const far = Math.hypot(c.foot.x - ix, c.foot.z - iz), other = canes[ARMS + (k ^ 1)];
    if (far > 9 || (far > 1.6 + 0.12 * sp && c.stepT <= 0 && other.stepT <= 0.04)) { c.foot.set(ix, ground(ix, iz), iz); if (far <= 9) { c.stepT = 0.2; if (Math.random() < 0.5) say('dig', { p: c.foot.clone() }); } }
    c.tip.copy(c.foot); c.tip.y += c.stepT > 0 ? 1.5 * Math.sin((Math.PI * c.stepT) / 0.2) : -0.3; c.under = c.stepT <= 0;
    cD.copy(c.foot).sub(c.root).setY(0);
    c.rate = 30; c.straight = 0.45; c.lenWant = c.root.distanceTo(c.tip) * 1.14 + 0.4; c.bow.set(cD.x * 0.3, 0.9 + 0.2 * floatH, cD.z * 0.3); c.thick = 1.35; c.glowWant = 0;
  }
  function canesFrame(dt) {
    thick += (thickWant - thick) * Math.min(1, dt * 2);
    roses.visible = phase !== 'idle'; roses.material.uniforms.uGlow.value = Math.max(emberK * 0.9, ...canes.map((c) => c.glow * 0.8));
    for (const c of canes) { c.shownWant = c.i < canesN && phase !== 'idle' && !c.furled ? 1 : 0; caneJob(c, dt); caneStep(c, dt); }
  }
  function canesClear() { roses.visible = false; for (const c of canes) { c.job = null; c.shown = 0; c.shownWant = 0; c.mesh.visible = false; c.fresh = true; c.furled = false; c.glow = c.glowWant = 0; } }
  /** A cane taken in hand by what he is doing: it is held where that puts it until it is let go (`free`). */
  const take = (c) => { if (c) c.job = { kind: 'held', t: 0 }; return c; };
  const free = (c) => { if (c?.job?.kind === 'held') c.job = null; };

  // ===================================================================================== the great briars
  // What came up out of the ground under them, as he is first, was thorns: a ring of spikes where a mark had been.
  // It is one thing now, and greater: a briar as thick as a man, thorned, that breaks out of the ground where it was
  // marked, rises, bends over, and comes after them along the ground wherever they go, as the pillars of their own
  // earth magic go after what they are sent at. Come near, it rears, and a round is marked on the ground under
  // them, settled from the first; a moment, and it strikes down into the round: whoever is still within it is struck
  // and thrown, whoever has left it is not. Then it stands where it has grown, and after a while withers.
  // And there are slighter ones, that he calls up the whole fight without a pause (`sprouts`): each only comes up
  // out of a round that was marked, and strikes whoever is within it as it comes.
  // None of them withers of itself: each stands where it has grown until it is destroyed (cut, broken by what
  // bursts, burnt), so that the place fills with them unless they are cleared; only when there is no room for
  // another does the one that has stood longest give way.
  // And it can be cut, as a wall can: a Cleave through it, or one cut of the Cleave's barrage across it, and it is
  // cut there, at that place and along that plane: what is left standing ends in a flat face of pale wood, red at
  // the heart, and what is beyond comes away whole, slides off along the cut, falls, strikes the ground and lies.
  const VINE = { most: 46, live: 38, lashes: 2, nodes: 30, seg: 1.5, rad: 8, r0: 0.62, speed: 39, turn: 5.7, turnMore: 2.7, tell: 0.7, life: 4.4, stand: 2.4, near: 1.7, lunge: 7, quick: 1.3, rear: 0.12, ring: 1.5, lashR: 1.15, hurt: 15, stump: 3, lie: 3.4 };
  // (a briar is drawn as rings along it: five more than it has stretches, for the face of a cut. And there are more
  // of them than may grow at once (`live`): what is cut from one is a thing of its own, and takes a place among them.)
  const RINGS = VINE.nodes + 5, PALE = [0.9, 0.7, 0.48], HEART = [0.6, 0.09, 0.08];
  const vines = Array.from({ length: VINE.most }, () => {
    const NT = RINGS * VINE.rad, TH2 = RINGS * 2, VN = NT + TH2 * 4;
    const g = new THREE.BufferGeometry(), pos = new Float32Array(VN * 3), nor = new Float32Array(VN * 3), col = new Float32Array(VN * 3), glo = new Float32Array(VN), idx = [];
    for (let q = 0; q < RINGS - 1; q++) for (let r = 0; r < VINE.rad; r++) { const a = q * VINE.rad + r, b = q * VINE.rad + ((r + 1) % VINE.rad), c = a + VINE.rad, d = b + VINE.rad; idx.push(a, c, b, b, c, d); }
    for (let k = 0; k < TH2; k++) { const o = NT + k * 4; idx.push(o, o + 1, o + 3, o + 1, o + 2, o + 3, o + 2, o, o + 3); }
    for (let v = NT; v < VN; v++) { const tip = (v - NT) % 4 === 3; col.set(tip ? [0.42, 0.3, 0.2] : [0.065, 0.044, 0.032], v * 3); glo[v] = tip ? 1 : 0.1; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glo, 1)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, caneMat()); mesh.frustumCulled = false; mesh.visible = false; mesh.castShadow = true; scene.add(mesh);
    return {
      mesh, pos, nor, col, glo, NT, on: false, state: '', t: 0, pts: Array.from({ length: VINE.nodes }, () => V()), n: 0, head: V(), dir: V(0, 1, 0), k: 0, struck: false, tell: 0, speed: VINE.speed, hurt: VINE.hurt, seed: Math.random() * 9,
      // (once it is cut, what it is drawn from: `rn` rings; rp: where each is (those of what came away: about its
      // middle C, turned by Q); rad: how thick; kind: 0 bark, 1 a cut face that looks along it, 2 one that looks back,
      // 3 the bark's edge about a face; id: which stretch of the briar it was, for its thorns; cn: the plane of the cut)
      solid: false, log: false, dead: false, rn: 0, rp: Array.from({ length: RINGS }, () => V()), rad: new Float32Array(RINGS), kind: new Uint8Array(RINGS), id: new Float32Array(RINGS),
      us: Array.from({ length: RINGS }, () => V(1, 0, 0)), u0: V(1, 0, 0), cn: V(0, 1, 0), C: V(), Q: new THREE.Quaternion(), vel: V(), om: V(), len: 1, calm: 0, asleep: false, sleptAt: 0, landed: false, flash: 0,
    };
  });
  const vT = V(), vU = V(), vV = V(), vP = V(), vD = V(), vX = V(), vN = V(), qT = new THREE.Quaternion();
  const rP = Array.from({ length: RINGS }, () => V()), rR = new Float32Array(RINGS), rK = new Uint8Array(RINGS), rI = new Float32Array(RINGS);
  /** How thick a briar that has not been cut is at its i-th ring of `count` (grown to its full: times its k). */
  const vineR = (v, i, count) => (i === count - 1 ? 0.03 : VINE.r0 * (v.fat ?? 1) * (1 - 0.8 * Math.pow(count > 1 ? i / (count - 1) : 0, 1.3)) * (1 + 0.1 * Math.sin(i * 1.7 + v.seed)));
  /** Its colours: bark, darker toward its root; and where it has been cut, the face: pale wood, red at the heart, that glows a moment. */
  function vinePaint(v) {
    const { col, glo } = v;
    for (let q = 0; q < RINGS; q++) {
      const j = v.solid ? Math.min(q, v.rn - 1) : q, kd = v.solid ? v.kind[j] : 0, u = Math.min(1, (v.solid ? v.id[j] : q) / VINE.nodes);
      const face = kd === 1 || kd === 2, c = face ? (v.rad[j] < 0.01 ? HEART : PALE) : null;
      for (let r = 0; r < VINE.rad; r++) { const o = q * VINE.rad + r; col[o * 3] = c ? c[0] : 0.05 + 0.03 * u; col[o * 3 + 1] = c ? c[1] : 0.034 + 0.02 * u; col[o * 3 + 2] = c ? c[2] : 0.026 + 0.012 * u; glo[o] = face ? 0.25 : 0.1; }
    }
    const a = v.mesh.geometry.attributes; a.aCol.needsUpdate = true; a.aGlow.needsUpdate = true;
  }
  /**
   * A great briar breaks out of the ground at `from`, `tell` (s) after it is marked there, and goes after them. Or
   * (`burst`: how wide the round it is marked with, m) a slighter one, that only comes up: straight out of its round,
   * striking whoever is within it as it comes; it leans over a little, and stands there until it is destroyed.
   */
  function vineUp(from, { tell = VINE.tell, speed = VINE.speed, hurt = VINE.hurt, told = false, burst = 0 } = {}) {
    // (only so many at once, standing ones and cut ones counted: what has come away from them is not. They stand
    // until they are destroyed: so, when there is no room for another, the one that has stood longest gives way)
    let live = 0, old = null; for (const x of vines) if (x.on && !x.log) { live++; if (x.state === 'stand' && !x.lash && !x.dead && (!old || x.t > old.t)) old = x; }
    if (live >= VINE.live - (burst ? 2 : 0) - 1 && old) { old.state = 'wither'; old.t = 0; }
    const v = live < VINE.live - (burst ? 2 : 0) ? vines.find((x) => !x.on) : null; if (!v) return null;
    const gy = ground(from.x, from.z);
    v.on = true; v.state = 'tell'; v.t = 0; v.n = 1; v.pts[0].set(from.x, gy - 1.2, from.z); v.head.copy(v.pts[0]); v.dir.set(rnd(0.15), 1, rnd(0.15)).normalize(); v.k = 0; v.struck = false; v.tell = tell; v.speed = speed; v.hurt = hurt; v.lash = null; v.rest = null; v.cool = 1; v.glowK = 0; v.lunge = null;
    v.burst = burst; v.mute = false; v.rested = false; v.fat = burst ? 0.55 : 1; v.tall = SPROUT.tall + Math.floor(Math.random() * 2); (v.lean ??= V()).set(rnd(0.45), 1, rnd(0.45)).normalize();
    v.solid = false; v.log = false; v.dead = false; v.flash = 0; vinePaint(v);
    if (burst) lockMark(mark(from, burst, tell, 0, 'disc')); else if (!told && tell > 0) mark(from, 2.1, tell);
    return v;
  }
  function vineDraw(v) {
    const pos = v.pos, nor = v.nor;
    // (its rings: as it has grown; or, once cut, as it was when it was cut; and what came away, wherever it has got to)
    let count;
    if (v.solid) {
      count = v.rn;
      for (let j = 0; j < count; j++) { rP[j].copy(v.rp[j]); if (v.log) rP[j].applyQuaternion(v.Q).add(v.C); rR[j] = v.rad[j] * v.k; rK[j] = v.kind[j]; rI[j] = v.id[j]; }
      vN.copy(v.cn); vU.copy(v.u0); if (v.log) { vN.applyQuaternion(v.Q); vU.applyQuaternion(v.Q); }
    } else {
      count = v.n + 1;
      for (let i = 0; i < count; i++) { rP[i].copy(i < v.n ? v.pts[i] : v.head); rR[i] = vineR(v, i, count) * v.k; rK[i] = 0; rI[i] = i; }
      vU.set(1, 0, 0);
    }
    let o = 0;
    for (let q = 0; q < RINGS; q++) {
      const i = Math.min(q, count - 1), P = rP[i], r = rR[i], kd = rK[i], id = rI[i];
      // (the way it runs here: from the ring before to the ring after, passing over whatever rings lie where this one does, as those of a cut face do)
      let a = i, b = i; while (b < count - 1 && rP[b].distanceToSquared(P) < 1e-6) b++; while (a > 0 && rP[a].distanceToSquared(P) < 1e-6) a--;
      vT.copy(rP[b]).sub(rP[a]); if (vT.lengthSq() < 1e-6) vT.copy(v.dir); vT.normalize();
      vU.addScaledVector(vT, -vU.dot(vT)); if (vU.lengthSq() < 1e-4) vU.set(0, 0, 1).addScaledVector(vT, -vT.z); vU.normalize(); vV.crossVectors(vT, vU);
      if (q < count) v.us[q].copy(vU);
      // (a ring of a cut face lies in the plane of the cut, not square to the briar: each point of it is moved along the briar into that plane)
      let den = kd ? vT.dot(vN) : 1; if (kd && Math.abs(den) < 0.3) den = den < 0 ? -0.3 : 0.3;
      const fs = kd === 1 ? 1 : -1;
      for (let j = 0; j < VINE.rad; j++) {
        const an = (j / VINE.rad) * TAU + id * 0.5, cx = Math.cos(an), sx = Math.sin(an), nx = vU.x * cx + vV.x * sx, ny = vU.y * cx + vV.y * sx, nz = vU.z * cx + vV.z * sx;
        const sl = kd ? (-r * (nx * vN.x + ny * vN.y + nz * vN.z)) / den : 0;
        pos[o] = P.x + nx * r + vT.x * sl; pos[o + 1] = P.y + ny * r + vT.y * sl; pos[o + 2] = P.z + nz * r + vT.z * sl;
        if (kd === 1 || kd === 2) { nor[o] = vN.x * fs; nor[o + 1] = vN.y * fs; nor[o + 2] = vN.z * fs; } else { nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; }
        o += 3;
      }
      // (two thorns to each stretch of it, on its two sides, raked back; none on a cut face)
      for (let k = 0; k < 2; k++) {
        const t0 = (v.NT + (q * 2 + k) * 4) * 3;
        if (q >= count - 1 || r < 0.04 || kd) { for (let z = 0; z < 12; z++) pos[t0 + z] = 0; continue; }
        const an = id * 2.4 + k * Math.PI + v.seed, Ln = r * 1.5 + 0.12;
        vD.copy(vU).multiplyScalar(Math.cos(an)).addScaledVector(vV, Math.sin(an));
        let w = t0;
        for (const da of [-0.5, 0.5]) { vX.copy(vU).multiplyScalar(Math.cos(an + da)).addScaledVector(vV, Math.sin(an + da)); pos[w] = P.x + vX.x * r; pos[w + 1] = P.y + vX.y * r; pos[w + 2] = P.z + vX.z * r; nor[w] = vD.x; nor[w + 1] = vD.y; nor[w + 2] = vD.z; w += 3; }
        pos[w] = P.x + vD.x * r * 0.8 + vT.x * r * 1.4; pos[w + 1] = P.y + vD.y * r * 0.8 + vT.y * r * 1.4; pos[w + 2] = P.z + vD.z * r * 0.8 + vT.z * r * 1.4; nor[w] = vD.x; nor[w + 1] = vD.y; nor[w + 2] = vD.z; w += 3;
        pos[w] = P.x + vD.x * (r + Ln) - vT.x * Ln * 0.5; pos[w + 1] = P.y + vD.y * (r + Ln) - vT.y * Ln * 0.5; pos[w + 2] = P.z + vD.z * (r + Ln) - vT.z * Ln * 0.5; nor[w] = vD.x; nor[w + 1] = vD.y; nor[w + 2] = vD.z;
      }
    }
    v.mesh.geometry.attributes.position.needsUpdate = true; v.mesh.geometry.attributes.normal.needsUpdate = true;
    v.mesh.material.uniforms.uGlow.value = Math.max(v.glowK ?? 0, v.flash ?? 0, v.state === 'grow' ? 0.5 + 0.25 * Math.sin(clock.value * 12 + v.seed) : 0.1);
    v.mesh.visible = v.k > 0.01;
  }
  /**
   * A great briar is cut through: at X, on its stretch into its i-th ring, along a plane whose normal is n. What is
   * left standing ends there in a flat face, in the plane of the cut as a wall's is: pale wood, red at the heart. It
   * is dead: it stands a little, strikes no more, and withers. What is beyond comes away whole, a thing of its own
   * among the briars: it slides off along the cut, falls, strikes the ground, rolls, lies, and withers. Sparks fly
   * across the cut, and both faces glow a moment. push: it was burst, not cut: what comes away is thrown that way.
   */
  const FACE = [1, 0.9, 0.42, 0];
  function sever(v, i, X, n, { push = null } = {}) {
    const count = v.n + 1, at = (j) => (j < v.n ? v.pts[j] : v.head), R = []; for (let j = 0; j < count; j++) R.push(vineR(v, j, count));
    const A = at(i - 1), B = at(i), T = B.clone().sub(A), L = T.length() || 1; T.multiplyScalar(1 / L);
    const f = clamp(X.distanceTo(A) / L, 0, 1), rX = Math.max(0.05, lerp(R[i - 1], R[i], f)), idX = i - 1 + f;
    // (the face: the plane of the cut; but never so nearly along the briar that it would be a sliver of it)
    const cn = n.clone(); if (cn.dot(T) < 0) cn.negate();
    for (let q = 0; q < 2 && cn.dot(T) < 0.45; q++) cn.addScaledVector(T, 0.6).normalize();
    // ---- what comes away ----
    const w = vines.find((x) => !x.on) ?? vines.filter((x) => x.log).sort((a, b) => b.t - a.t)[0];
    if (w) {
      let j0 = i; if (j0 < count - 1 && at(j0).distanceTo(X) < 0.3) j0++;
      const P = [X, X, X, X]; for (let j = j0; j < count; j++) P.push(at(j));
      w.rn = P.length; w.C.set(0, 0, 0); for (let j = 3; j < P.length; j++) w.C.add(P[j]); w.C.multiplyScalar(1 / (P.length - 3));
      let len = 0;
      for (let j = 0; j < P.length; j++) {
        const src = j0 + j - 4;
        w.rp[j].copy(P[j]).sub(w.C); w.rad[j] = j < 4 ? rX * FACE[3 - j] : R[src]; w.kind[j] = j < 3 ? 2 : j === 3 ? 3 : 0; w.id[j] = j < 4 ? idX : src;
        if (j > 3) len += P[j].distanceTo(P[j - 1]);
      }
      w.on = true; w.state = 'log'; w.t = 0; w.k = Math.max(v.k, 0.6); w.solid = true; w.log = true; w.dead = true; w.seed = v.seed; w.n = 1; w.flash = 1; w.len = len; w.calm = 0; w.asleep = false; w.sleptAt = 0; w.landed = false; w.roll = 0; w.lash = null; w.rest = null; w.glowK = 0;
      w.cn.copy(cn); w.Q.identity(); w.u0.copy(v.us[Math.min(i, RINGS - 1)]); w.dir.copy(w.rp[w.rn - 1]).sub(w.rp[3]); if (w.dir.lengthSq() < 1e-6) w.dir.copy(T); w.dir.normalize(); w.head.copy(at(count - 1)); w.pts[0].copy(X);
      if (push) {
        w.vel.copy(push).multiplyScalar(5.5); w.vel.y = 3.5 + 1.5 * Math.random(); w.om.set(rnd(1), rnd(1), rnd(1)).multiplyScalar(2.4 / Math.max(1, len * 0.25));
      } else {
        // (down the plane of the cut, and off it to its own side; with the way it was going, if it was growing; and its cut end goes down first)
        const slide = V(0, -1, 0).addScaledVector(cn, cn.y); if (slide.lengthSq() > 1e-4) slide.normalize();
        w.vel.copy(slide).multiplyScalar(2.4).addScaledVector(cn, 1.3);
        if (v.state === 'grow') w.vel.addScaledVector(v.dir, v.speed * 0.45);
        const tip = X.clone().sub(w.C).cross(V(0, -1, 0)); if (tip.lengthSq() < 0.01) tip.set(rnd(1), 0, rnd(1));
        w.om.copy(tip.normalize()).multiplyScalar(0.7 + 0.3 * Math.random()).addScaledVector(T, rnd(0.5));
      }
      vinePaint(w);
    }
    // ---- what is left standing ----
    let m = i; if (m > 1 && A.distanceTo(X) < 0.3) m--;
    for (let j = 0; j < m; j++) { v.rp[j].copy(at(j)); v.rad[j] = R[j]; v.kind[j] = 0; v.id[j] = j; }
    for (let q = 0; q < 4; q++) { const j = m + q; v.rp[j].copy(X); v.rad[j] = rX * FACE[q]; v.kind[j] = q === 0 ? 3 : 1; v.id[j] = idX; }
    v.rn = m + 4; v.solid = true; v.log = false; v.dead = true; v.cn.copy(cn); v.u0.set(1, 0, 0); v.n = Math.max(1, m); v.head.copy(X); v.lash = null; v.rest = null; v.flash = 1; v.state = 'stand'; v.t = 0;
    vinePaint(v);
    // ---- and what is seen of the cut: sparks along it, across the briar; splinters, petals ----
    const across = V().crossVectors(cn, T); if (across.lengthSq() < 0.01) across.crossVectors(T, V(0, 1, 0)); if (across.lengthSq() < 0.01) across.set(1, 0, 0); across.normalize();
    for (let q = 0; q < 14; q++) {
      const sd = rnd(1), h = Math.random();
      fx.spawn({ kind: 3, x: X.x + across.x * sd * rX * 1.25, y: X.y + across.y * sd * rX * 1.25, z: X.z + across.z * sd * rX * 1.25, vx: across.x * sd * 8 + rnd(1.5), vy: across.y * sd * 8 + rnd(1.5) + 1, vz: across.z * sd * 8 + rnd(1.5), life: 0.18 + 0.2 * Math.random(), size: [0.3, 0.035], colour: q % 4 === 0 ? [1.6, 1.3, 1.0] : [1.5, 0.25 + 0.3 * h, 0.3] });
    }
    splinters(X.clone(), push ? 20 : 12, 10); petals(X.clone(), 12, 5, 0.4); say('hit', { p: X.clone() });
  }
  /**
   * What has come away from a briar that was cut, for one frame: it falls, turning; where any of it meets the ground
   * it is stopped there and turned by it (so an end that lands first brings the rest down flat), dragged, and so
   * comes to lie. (A rod, for how it turns: as heavy to turn as it is long.)
   */
  function logFrame(v, dt) {
    if (v.asleep) return;
    const h = Math.min(dt, 1 / 30), inv = 12 / (v.len * v.len + 2);
    v.vel.y -= 16 * h; v.C.addScaledVector(v.vel, h);
    const sp = v.om.length(); if (sp > 1e-5) { qT.setFromAxisAngle(vT.copy(v.om).multiplyScalar(1 / sp), sp * h); v.Q.premultiply(qT).normalize(); }
    let deep = 0, hard = 0, lo = 1e9, hi = -1e9;
    for (let j = 3; j < v.rn; j++) {
      vP.copy(v.rp[j]).applyQuaternion(v.Q);
      const pen = ground(v.C.x + vP.x, v.C.z + vP.z) + Math.max(0.08, v.rad[j] * v.k * 0.85) - (v.C.y + vP.y);
      if (pen <= -0.05) continue;
      const along = v.rp[j].dot(v.dir); if (along < lo) lo = along; if (along > hi) hi = along;
      if (pen <= 0) continue;
      if (pen > deep) deep = pen;
      vD.crossVectors(v.om, vP).add(v.vel);
      if (vD.y >= 0) continue;
      const jn = (-(1 + (vD.y < -2.5 ? 0.22 : 0)) * vD.y) / (1 + inv * (vP.x * vP.x + vP.z * vP.z));
      hard = Math.max(hard, -vD.y);
      v.vel.y += jn; v.om.x -= inv * vP.z * jn; v.om.z += inv * vP.x * jn;
      const tl = Math.hypot(vD.x, vD.z);
      if (tl > 1e-3) { const jt = Math.min(0.6 * jn, tl * 0.5), Jx = (-vD.x / tl) * jt, Jz = (-vD.z / tl) * jt; v.vel.x += Jx; v.vel.z += Jz; v.om.x += inv * vP.y * Jz; v.om.y += inv * (vP.z * Jx - vP.x * Jz); v.om.z -= inv * vP.y * Jx; }
    }
    if (deep > 0) {
      v.C.y += Math.min(deep, 0.25) * 0.8;
      const d = Math.exp(-1.8 * h); v.vel.x *= d; v.vel.z *= d; v.om.multiplyScalar(Math.exp(-1.1 * h));
      if (hard > 2.2 && !v.landed) { v.landed = true; const q = V(v.C.x, ground(v.C.x, v.C.z), v.C.z); dust(q, 5, 1.2 + v.len * 0.05); say('slam', { p: q, big: 0.35 }); shake = Math.max(shake, 0.25 * Math.max(0, 1 - camera.position.distanceTo(q) / 25)); }
      // (a bent one borne at its two ends with its bend in the air does not stay so: it rolls over, about its own length, and lies flat)
      const borne = hi - lo > 0.3 * v.len || v.len < 1.5, up2 = v.C.y - ground(v.C.x, v.C.z) > 0.8;
      if (borne && up2) { if (!v.roll) v.roll = Math.random() < 0.5 ? -1 : 1; v.om.addScaledVector(vT.copy(v.dir).applyQuaternion(v.Q), v.roll * 5 * h); }
      if (v.vel.lengthSq() < 0.5 && v.om.lengthSq() < 0.4 && borne && !up2) { v.calm += h; if (v.calm > 0.35) { v.asleep = true; v.sleptAt = v.t; } } else v.calm = 0;
    }
    if (v.t > 6 && !v.asleep) { v.asleep = true; v.sleptAt = v.t; }
  }
  /** A great briar within reach of Mahoraga's blade as he strikes is cut through by it (as a Cleave cuts one). */
  function chopped(v) {
    const him = giant(); if (!him?.striking) return false;
    const H = foe.height ?? 4, count = v.n + 1;
    for (let i = 1; i < count; i++) {
      const A = v.pts[i - 1], B = i < v.n ? v.pts[i] : v.head, mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, mz = (A.z + B.z) / 2;
      if (Math.hypot(mx - foe.pos.x, mz - foe.pos.z) > 3.6 || my < foe.pos.y + 0.3 || my > foe.pos.y + H * 1.05) continue;
      // (his blade comes across before him: the cut lies across his way, leaning)
      const X = V(mx, my, mz), n = V(B.x - A.x, B.y - A.y, B.z - A.z).normalize().add(V(rnd(0.5), 0.5 + rnd(0.3), rnd(0.5))).normalize();
      sever(v, i, X, n); choppedN++; say('hit', { p: X.clone() }); shake = Math.max(shake, 0.3 * Math.max(0, 1 - camera.position.distanceTo(X) / 40));
      return true;
    }
    return false;
  }
  let lashN = 0;
  function vinesFrame(dt) {
    lashN = 0; for (const v of vines) if (v.on && v.lash) lashN++;
    for (const v of vines) {
      if (!v.on) continue;
      if (!v.solid && (v.state === 'grow' || v.state === 'stand') && chopped(v)) { if (v.lunge) { offMark(v.lunge.mk); v.lunge = null; } vineDraw(v); continue; }
      v.t += dt; v.glowK = 0; v.flash = Math.max(0, (v.flash ?? 0) - dt * 2.4);
      if ((phase !== 'fight' || act?.kind === 'reel') && v.state !== 'wither') { v.state = 'wither'; v.t = 0; v.lash = null; if (v.lunge) { offMark(v.lunge.mk); v.lunge = null; } }
      if (v.state === 'tell') {
        if (v.t >= v.tell) { v.state = 'grow'; v.t = 0; const q = V(v.pts[0].x, v.pts[0].y + 1.3, v.pts[0].z), sl = v.burst ? 0.45 : 1; dust(q, v.burst ? 4 : 7, 1.8 * (v.burst ? 0.7 : 1)); splinters(q, v.burst ? 5 : 10, 9); say('erupt', { p: q, big: 0.8 * sl }); shake = Math.max(shake, 0.45 * sl * Math.max(0, 1 - camera.position.distanceTo(q) / 30)); if (!v.burst) world.chip?.(q.x, q.z, 1.5, 0.55); }
      } else if (v.state === 'grow') {
        v.k = Math.min(1, v.k + dt * 4);
        const T2 = tMid(vX), gy = ground(v.head.x, v.head.z), rising = v.head.y < gy + 1.7;
        vD.copy(T2).sub(v.head); const far = vD.length() || 1; vD.multiplyScalar(1 / far);
        if (v.burst) {
          // (a slight one: straight up out of its round, and whoever is still within the round is struck as it comes)
          if (!v.struck) {
            v.struck = true; const c = V(v.pts[0].x, gy + 0.9, v.pts[0].z);
            const hit = told('sprout', deal({ kind: 'blow', phenomenon: 'thicket', at: c, r: v.burst - BODY, amount: v.hurt, dir: V(0, 1, 0), push: 4, lift: 7, from: me, falloff: false }));
            if (hit.length) { petals(c, 12, 5, 0.4); splinters(c, 6, 8); say('hit', { p: c.clone() }); shake = Math.max(shake, 0.45); }
          }
          v.dir.lerp(v.lean, Math.min(1, dt * 6)).normalize(); v.head.addScaledVector(v.dir, Math.min(SPROUT.speed * dt, VINE.seg));
          if (v.head.distanceTo(v.pts[v.n - 1]) >= VINE.seg) { v.pts[v.n].copy(v.head); v.n++; if (Math.random() < 0.4) petals(v.head.clone(), 2, 3, 0.4); }
          if (v.n >= v.tall) { vineStands(v); v.mute = true; }
        } else if (v.lunge) {
          // (settled: the round is marked under them; it rears a moment, longer if they are very near, then strikes down
          // into the round, faster than it came: whoever is within the round as it lands is struck, and no one else)
          const U = v.lunge, fast = v.speed * VINE.quick;
          v.glowK = 1;
          if (U.wait > 0) { U.wait -= dt; v.dir.lerp(vP.set(U.dir.x * 0.3, 1, U.dir.z * 0.3).normalize(), Math.min(1, dt * 8)).normalize(); v.head.addScaledVector(v.dir, 3.5 * dt); }
          else {
            vD.copy(U.to).sub(v.head); const left = vD.length(), go = Math.min(left, fast * dt);
            if (left > 1e-3) { v.dir.copy(vD).multiplyScalar(1 / left); for (let q = go; q > 1e-4; ) { const st = Math.min(q, VINE.seg * 0.9); v.head.addScaledVector(v.dir, st); q -= st; if (v.head.distanceTo(v.pts[v.n - 1]) >= VINE.seg && v.n < VINE.nodes - 1) { v.pts[v.n].copy(v.head); v.n++; } } }
            if (left - go <= 0.05) {
              const q = U.to.clone(), hit = told('briar', deal({ kind: 'blow', phenomenon: 'thicket', at: q, r: VINE.ring - BODY, amount: v.hurt, dir: V(U.dir.x, 0.3, U.dir.z).normalize(), push: 14, lift: 8, from: me, falloff: false }));
              petals(q, 16 + 8 * hit.length, 6, 0.5); splinters(q, 10, 10); dust(q, 5, 1.6); say('slam', { p: q, big: 0.8 }); shake = Math.max(shake, hit.length ? 0.75 : 0.4 * Math.max(0, 1 - camera.position.distanceTo(q) / 30)); if (hit.length) instant(q, 0.08, 0.7, v.dir.clone());
              if (ruin && ruin.touches(q, 0.9)) blastOwn(q.clone(), 2.0, 0.9);
              vineStands(v);
            }
          }
        } else {
          // (up out of the ground first; then over it, at about a man's height, toward them)
          if (rising) vD.set(vD.x * 0.4, 1, vD.z * 0.4).normalize(); else if (far > 3.5) { vD.y += clamp((gy + 1.3 - v.head.y) * 0.6, -0.35, 0.8); vD.normalize(); }
          const ang = Math.acos(clamp(v.dir.dot(vD), -1, 1)), most = (VINE.turn + VINE.turnMore * v.t) * dt * (rising ? 2.4 : 1);
          if (ang <= most) v.dir.copy(vD); else v.dir.lerp(vD, most / ang).normalize();
          for (let left = v.speed * dt; left > 1e-4 && v.n < VINE.nodes - 1; ) { const go = Math.min(left, VINE.seg - Math.min(VINE.seg, v.head.distanceTo(v.pts[v.n - 1])) + 1e-3); v.head.addScaledVector(v.dir, go); left -= go; if (v.head.distanceTo(v.pts[v.n - 1]) >= VINE.seg) { v.pts[v.n].copy(v.head); v.n++; if (Math.random() < 0.4) petals(v.head.clone(), 2, 3, 0.4); } }
          // (near enough, whichever way it was going: where they stand is marked, a round, settled from the first; it
          // rears, and then it strikes there, and nowhere else)
          if (!rising && far < VINE.lunge && !(foe === you && (you.felled || you.held))) {
            const T0 = tPos(), to = V(T0.x, ground(T0.x, T0.z) + 0.9, T0.z), dist = to.distanceTo(v.head), wait = Math.max(VINE.rear, 0.5 - dist / (v.speed * VINE.quick));
            v.lunge = { to, dir: V(to.x - v.head.x, 0, to.z - v.head.z).normalize(), wait, mk: lockMark(mark(to, VINE.ring, wait + dist / (v.speed * VINE.quick) + 0.03, 0, 'disc')) };
            say('tell', { p: v.head.clone() });
          }
          if (ruin && Math.random() < 0.3 && ruin.touches(v.head, 0.9)) blastOwn(v.head.clone(), 2.0, 0.9);
          if (!v.lunge && (v.t > VINE.life || v.n >= VINE.nodes - 1)) vineStands(v);
        }
      } else if (v.state === 'log') {
        // (what came away from one that was cut: it falls and lies, and after a while withers where it lies)
        logFrame(v, dt);
        if (v.asleep && v.t - v.sleptAt > VINE.lie) { v.state = 'wither'; v.t = 0; }
      } else if (v.state === 'stand') {
        // (it stands until it is destroyed: cut, broken by what bursts, or burnt away by fire under it; a great one
        // strikes from where it stands, a slight one only stands; one that has been cut stands a little and is done)
        v.k = Math.min(1, v.k + dt * 4);
        if (v.dead) { if (v.t > VINE.stump) { v.state = 'wither'; v.t = 0; } }
        else if (!v.mute) vineLash(v, dt);
        v.burnT = (v.burnT ?? 0) - dt;
        if (v.burnT <= 0 && fire?.near) { v.burnT = 0.3; const mid2 = v.pts[Math.floor(v.n / 2)]; if (fire.near(v.head.x, v.head.z, 1.6) > 0 || fire.near(mid2.x, mid2.z, 1.6) > 0) { v.state = 'wither'; v.t = 0; v.lash = null; say('hit', { p: v.head.clone() }); for (let i = 1; i < v.n; i += 2) splinters(v.pts[i].clone(), 3, 5); } }
      }
      else { v.k = Math.max(0, Math.min(v.k, 1 - v.t / 0.9)); if (v.k <= 0) { v.on = false; v.mesh.visible = false; continue; } }
      // (one that only stands, whole and still, is as it was drawn last: it is not drawn again)
      const rests = v.state === 'stand' && !v.lash && v.flash <= 0 && v.k >= 1 && !v.solid;
      if (rests && v.rested) continue;
      v.rested = rests;
      vineDraw(v);
    }
  }
  /** A great briar comes to stand where it has grown: and after a breath it is his again, to strike with. */
  const vineStands = (v) => { v.state = 'stand'; v.t = 0; v.cool = 0.9 + 0.8 * Math.random(); v.rest = null; v.lash = null; v.lunge = null; };
  /**
   * A great briar that stands strikes at them, as the canes of his back do, when they are within its reach: its end
   * rears back and up, alight, a mark is drawn where it will come down, and it comes down there; then it lies as it
   * lay. Again and again, for as long as it stands: so that it is to be cut, or burnt, or broken, or kept away from.
   * (From where it bends: its last seven stretches; the rest of it does not move.)
   */
  function vineLash(v, dt) {
    if (v.dead || v.n < 5) return;
    const pi = Math.max(1, v.n - 8), P = v.pts[pi];
    if (!v.rest) { v.rest = []; for (let i = pi + 1; i < v.n; i++) v.rest.push(v.pts[i].clone()); v.rest.push(v.head.clone()); let L = 0, was = P; for (const q of v.rest) { L += q.distanceTo(was); was = q; } v.reach = L; }
    const m = v.rest.length, restHead = v.rest[m - 1];
    if (!v.lash) {
      v.cool -= dt;
      const far = tMid(vX).distanceTo(P), free2 = !(foe === you && (you.felled || you.held));
      if (v.cool > 0 || far > v.reach * 0.95 + 0.8 || phase !== 'fight' || !free2 || lashN >= VINE.lashes) return;
      lashN++;
      v.lash = { t: 0, tell: 0.72, aim: lead(0.2, 0.5), end: V(), struck: false, mk: null }; say('tell', { p: P.clone() });
    }
    const j = v.lash; j.t += dt;
    let rate = 9;
    // (where it will come down: as far toward them as it reaches. A round is marked there: it goes with them, and then is settled)
    const set = j.t >= j.tell - LOCK.line;
    if (!set) j.aim.copy(lead(0.2, 0.5));
    { const to = vD.copy(j.aim).sub(P), tl = to.length() || 1; if (tl > v.reach * 0.97) to.multiplyScalar((v.reach * 0.97) / tl); j.end.copy(P).add(to); j.end.y = Math.max(j.end.y, ground(j.end.x, j.end.z) + 0.3); }
    if (j.t < j.tell) { j.mk ??= mark(j.end, VINE.lashR, j.tell + 0.06, 0, 'disc'); if (set) lockMark(j.mk); else moveMark(j.mk, j.end); }
    if (j.t < j.tell) {
      // (drawn back and up, away from where it will come down, alight)
      const k = smooth(j.t, 0, j.tell * 0.8), back = vD.copy(P).sub(j.aim).setY(0), bl = back.length() || 1;
      vP.copy(P).addScaledVector(back, 1.3 / bl); vP.y = P.y + v.reach * 0.72;
      vT.copy(restHead).lerp(vP, k); v.glowK = 0.3 + 0.7 * k;
    } else if (j.t < j.tell + 0.4) {
      vT.copy(j.end); rate = 36; v.glowK = 1;
      if (!j.struck && j.t - j.tell > 0.06) {
        // (what is struck is whoever is within the round that was marked)
        j.struck = true;
        const hit = told('briar lash', deal({ kind: 'blow', phenomenon: 'thicket', at: V(j.end.x, ground(j.end.x, j.end.z) + 0.9, j.end.z), r: VINE.lashR - BODY, amount: 9, dir: V(j.end.x - P.x, 0.15, j.end.z - P.z).normalize(), push: 9, lift: 3, from: me, falloff: false }));
        const q = j.end.clone(); petals(q, 6 + 8 * hit.length, 5, 0.3); if (q.y - ground(q.x, q.z) < 0.8) dust(q, 3, 1); say('lash', { p: q, big: 0.7 }); if (hit.length) { splinters(q, 6, 8); shake = Math.max(shake, 0.4); }
      }
    } else if (j.t < j.tell + 1.0) { vT.copy(restHead); v.glowK = 0.2; }
    else { v.lash = null; v.cool = 2.4 + 1.6 * Math.random(); v.head.copy(restHead); for (let i = 0; i < m - 1; i++) v.pts[pi + 1 + i].copy(v.rest[i]); return; }
    v.head.lerp(vT, Math.min(1, dt * rate));
    // (what is between where it bends and its end lies along a curve from the one to the other, leaving the way it grew)
    const tan = vP.copy(P).sub(v.pts[pi - 1]).normalize(), cx = P.x + tan.x * v.reach * 0.5, cy = P.y + tan.y * v.reach * 0.5 + 0.4, cz = P.z + tan.z * v.reach * 0.5;
    for (let i = 0; i < m - 1; i++) { const u = (i + 1) / m, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; v.pts[pi + 1 + i].set(a * P.x + b * cx + c * v.head.x, a * P.y + b * cy + c * v.head.y, a * P.z + b * cz + c * v.head.z); }
  }
  /** His briars that stand are told to strike, one after another (when he throws his own). */
  function rouseVines() { let k = 0; for (const v of vines) if (v.on && v.state === 'stand' && !v.lash) v.cool = Math.min(v.cool, 0.1 + 0.2 * k++); }
  /** Something has burst at q, so wide: a great briar within it is broken there (across itself, a little askew), and what is beyond is thrown from the burst. Says how many. */
  function hurtVines(q, r) {
    let n = 0;
    for (const v of vines) {
      if (!v.on || v.solid || v.state === 'tell' || v.state === 'wither') continue;
      for (let i = 1; i <= v.n; i++) {
        const at = i < v.n ? v.pts[i] : v.head;
        if (at.distanceTo(q) > r + 0.7) continue;
        const was = v.pts[i - 1], way = at.clone().sub(q).setY(0); if (way.lengthSq() < 1e-4) way.set(1, 0, 0); way.normalize();
        const X = was.clone().lerp(at, 0.5 + 0.4 * Math.random()), nn = at.clone().sub(was).normalize().add(V(rnd(0.35), rnd(0.35), rnd(0.35))).normalize();
        sever(v, i, X, nn, { push: way }); shake = Math.max(shake, 0.3); n++; break;
      }
    }
    return n;
  }
  // (Whatever bursts where things are built bursts through the physics (ruin.blast): their spells, a pillar of their
  // earth, a blast. That is listened for, and breaks a briar it reaches. His own blows go by another door: they do not.)
  let blastOwn = () => {};
  if (ruin) { const blast0 = ruin.blast.bind(ruin); blastOwn = (...a) => blast0(...a); ruin.blast = (q, r, ...more) => { if (phase === 'fight') hurtVines(q, (r ?? 1) * 0.85); return blast0(q, r, ...more); }; }
  function vinesClear() { for (const v of vines) { v.on = false; v.mesh.visible = false; v.solid = false; v.log = false; v.dead = false; } }
  /**
   * A cut (a sheet from an eye, as a Cleave's is) through whatever great briars it meets: each is cut where the sheet
   * crosses it, at that very place and along the sheet (see `sever`). Says how many. sheet.near, sheet.far: only
   * between so far and so far from the eye (one cut of the barrage: it cuts what is where it is, not all that is
   * before it or behind). loud: a Cleave's: the instant is held on it.
   */
  function cutVines(sheet, slack = 0.08, loud = true) {
    let cuts = 0, where = null;
    const most = sheet.far ?? sheet.reach + 2, least = sheet.near ?? 0;
    for (const v of vines) {
      if (!v.on || v.solid || v.state === 'tell' || v.state === 'wither') continue;
      const count = v.n + 1, at = (i) => (i < v.n ? v.pts[i] : v.head);
      for (let i = 1; i < count; i++) {
        const a = at(i - 1), b = at(i), da = sheet.n.dot(vP.copy(a).sub(sheet.eye)), db = sheet.n.dot(vD.copy(b).sub(sheet.eye));
        // (it crosses the cut; or the cut runs along it, as it does when the briar is coming straight at whoever cuts: within a hand of it is in it)
        if (da * db > 0 && Math.min(Math.abs(da), Math.abs(db)) > 0.4) continue;
        const X = vX.copy(a).lerp(b, Math.abs(da) / Math.max(1e-6, Math.abs(da) + Math.abs(db))), w = vT.copy(X).sub(sheet.eye), far = w.length(), ang = Math.atan2(w.dot(sheet.e2), w.dot(sheet.e1));
        if (far > most || far < least || ang < Math.min(0, sheet.theta) - slack || ang > Math.max(0, sheet.theta) + slack) continue;
        where = X.clone(); sever(v, i, where, sheet.n);
        cuts++; break;
      }
    }
    if (cuts) { shake = Math.max(shake, loud ? 0.45 : 0.25); if (loud) instant(where, 0.06, 0.55); }
    return cuts;
  }

  // ===================================================================================== his garden
  // The Enclosed Garden. It was a hedge and a vault about them; it is the whole place now, and has no wall: named as
  // it always was, for it is the sky that is closed. He says its name, and from the foot of the sky all round a sky
  // the colour of wine rises to its crown, long clouds in it lit from under, and at the crown a great rose of light,
  // turning. The day goes crimson with it: the air, the light, and the grass itself, which is the dark of old
  // roses for as long as it stands. And it stands until he is brought down: it is not waited out.
  // Under it the ground is his. Great briars break out of it, a way off from them, and come after them (three at
  // once at most, fewer as he is first); where each breaks out the ground is torn; and they stand a long while
  // where they have grown, so that the place fills with them. The rose looks down: where it looks is marked, a
  // thread of its light stands there a second, and then all of it falls there. And he is fed by whatever is torn
  // under it: each time they are struck, a little of what was done to him is undone.
  // With the briar out of him as it will, all of that goes on, and sooner: briars of themselves for the rest of
  // the fight, the rose twice at a time.
  const SKY_R = 5600, GARDEN = { hush: 0.5, rise: 2.6, fall: 2.2 }, GAZE = { tell: 1.05, r: 2.5, hurt: 13 };
  // (what the day is under it: the air far off, the air toward the sun, the sky's light, the sun's; the grass's four greens; bare earth)
  const CRIMSON = { uHaze: [0.3, 0.03, 0.06], uHazeSun: [0.78, 0.17, 0.15], uSkyCol: [0.5, 0.13, 0.2], uSunCol: [1.12, 0.6, 0.55], uG1: [0.2, 0.045, 0.07], uG2: [0.36, 0.075, 0.1], uG3: [0.5, 0.2, 0.16], uG4: [0.1, 0.02, 0.05], uEarth: [0.24, 0.08, 0.08] };
  const daylight = {}, crimsonC = new THREE.Color();
  const garden = (() => {
    const U = air.uniforms;
    const uni = { ...Object.fromEntries(Object.keys(U).map((k) => [k, U[k]])), uT: clock, uK: { value: 0 }, uLit: { value: 0 }, uBreak: { value: 0 }, uVault: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: uni,
      vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uLit; uniform float uBreak; uniform float uVault; varying vec3 vL;
        void main() {
          vec3 d = normalize(vL); float e = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.z, d.x), zen = 1.5708 - e;
          // (it rises from its foot, its edge ragged and alight; at its end it goes from its crown down)
          float edge = uK * 1.75 - 0.3 + 0.06 * aNoise3(d * 9.0 + vec3(0.0, uT * 0.3, 0.0));
          if (e > edge) discard;
          float gone = uBreak * 2.1 - 0.24 * aNoise3(d * 6.0 + 3.0);
          if (uBreak > 0.0 && zen < gone) discard;
          float h = clamp(e / 1.5708, 0.0, 1.0);
          // ---- its sky: wine where it meets the hedge, to all but black overhead; long clouds, lit from under ----
          vec3 c = mix(vec3(0.62, 0.07, 0.09), vec3(0.15, 0.014, 0.04), smoothstep(0.0, 0.32, h));
          c = mix(c, vec3(0.014, 0.004, 0.014), smoothstep(0.28, 0.95, h));
          float cl = aNoise(vec2(az * 2.4 + uT * 0.006, e * 13.0)) * 0.65 + aNoise(vec2(az * 7.0 - uT * 0.01, e * 31.0)) * 0.35;
          c += vec3(0.8, 0.09, 0.11) * smoothstep(0.5, 0.85, cl) * (1.0 - smoothstep(0.05, 0.5, h)) * 0.6;
          // ---- at its crown: a rose of light, three rings of petals, turning; and its light down the sky ----
          if (zen < 0.66) {
            float r = zen / 0.66, a = az + uT * 0.035, pet = 0.0;
            pet += smoothstep(0.05, 0.0, abs(r - 0.24 * (0.74 + 0.26 * abs(cos(a * 2.5))))) * 1.2;
            pet += smoothstep(0.05, 0.0, abs(r - 0.52 * (0.8 + 0.2 * abs(cos(a * 4.0 + 0.9)))));
            pet += smoothstep(0.045, 0.0, abs(r - 0.86 * (0.86 + 0.14 * abs(cos(a * 6.5 + 2.1))))) * 0.8;
            float heart = 1.0 - smoothstep(0.07, 0.11, r);
            c += vec3(2.3, 0.2, 0.3) * (pet * 0.85 + heart * 1.5 + (1.0 - r) * (1.0 - r) * 0.5) * uLit;
          }
          c += vec3(1.2, 0.1, 0.16) * pow(abs(cos(az * 6.5 + uT * 0.02)), 50.0) * smoothstep(0.3, 1.0, e) * (1.0 - smoothstep(0.9, 1.3, e)) * 0.2 * uLit;
          // ---- the vault: canes woven across one another from its foot to its crown, thorned; a rose alight where two cross ----
          float wob = aNoise(vec2(az * 3.0, e * 5.0)) * 0.55, s1 = az / 6.2831853 * 16.0 + e * 2.6 + wob, s2 = az / 6.2831853 * 16.0 - e * 2.6 - wob * 0.8 + 0.31;
          float l1 = abs(fract(s1) - 0.5), l2 = abs(fract(s2) - 0.5), w = (0.055 + 0.05 * aNoise(vec2(az * 30.0, e * 30.0))) * (0.55 + 0.45 * cos(e));
          float th = max(step(0.86, fract(s2 * 7.0)) * smoothstep(w * 2.3, w, l1), step(0.86, fract(s1 * 7.0)) * smoothstep(w * 2.3, w, l2));
          float cane = max(max(smoothstep(w, w * 0.6, l1), smoothstep(w, w * 0.6, l2)), th);
          float fine = max(smoothstep(0.03, 0.015, abs(fract(s1 * 2.0 + 0.25 + wob) - 0.5)), smoothstep(0.03, 0.015, abs(fract(s2 * 2.0 + 0.7) - 0.5))) * 0.8;
          cane = max(cane, fine * (1.0 - smoothstep(0.5, 1.2, e)));
          vec3 bark = vec3(0.02, 0.012, 0.012) + vec3(0.3, 0.03, 0.045) * smoothstep(w * 0.2, w, min(l1, l2)) * (0.4 + 0.6 * uLit);
          c = mix(c, bark, cane * uVault);
          float cross = smoothstep(0.13, 0.02, l1) * smoothstep(0.13, 0.02, l2), rh = aHash(floor(vec2(s1, s2)));
          c += vec3(2.6, 0.2, 0.3) * cross * step(0.45, rh) * uLit * (0.55 + 0.45 * sin(uT * 2.6 + rh * 40.0)) * uVault;
          // (thick at its foot, where it grows out of the hedge)
          c = mix(c, vec3(0.016, 0.01, 0.01), smoothstep(0.2, 0.05, e) * uVault);
          // ---- its edges alight: as it rises; as it goes ----
          c += vec3(2.3, 0.28, 0.36) * smoothstep(0.05, 0.0, edge - e) * step(uK, 0.999);
          if (uBreak > 0.0) c += vec3(2.3, 0.28, 0.36) * smoothstep(0.1, 0.0, zen - gone);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(0.985, 0.985, 1, 240, 1, true), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: uni,
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AIR + /* glsl */ `uniform float uT; uniform float uK; uniform float uLit; uniform float uBreak; varying vec2 vU;
        void main() {
          // (forty metres of it from foot to the top of the cylinder, twelve of them under the ground it stands on)
          float a = vU.x * 52.0, bay = floor(a), bx = fract(a) - 0.5, v = vU.y;
          // (its top: ragged, in thorns)
          float top = 0.6 + 0.03 * aNoise(vec2(a * 1.3, 2.0)) + 0.035 * abs(fract(a * 5.0 + aNoise(vec2(a * 2.0, 5.0))) - 0.5) * 2.0 * step(0.3, aHash(vec2(floor(a * 5.0), 1.0)));
          if (v > top) discard;
          float n = aNoise(vec2(a * 0.7, v * 9.0)) * 0.6 + aNoise(vec2(a * 2.3 + 5.0, v * 23.0)) * 0.4, gone = uBreak * 1.5 - 0.2 + 0.5 * (v - 0.6) * uBreak;
          if (uBreak > 0.0 && n < gone) discard;
          // (thorn, grown thick: canes through one another, a thin light of the sky along the upper ones; leaves in it)
          float k1 = abs(fract(a * 2.0 + v * 26.0 + n * 1.4) - 0.5), k2 = abs(fract(a * 2.0 - v * 26.0 - n * 1.1 + 0.4) - 0.5), wv = smoothstep(0.2, 0.05, min(k1, k2));
          vec3 c = mix(vec3(0.03, 0.045, 0.026), vec3(0.022, 0.014, 0.013), wv) * (0.6 + 0.8 * aNoise(vec2(a * 9.0, v * 120.0)));
          c += vec3(0.22, 0.03, 0.04) * wv * smoothstep(0.3, top, v) * (0.3 + 0.7 * uLit);
          // (roses in it)
          vec2 rc = vec2(a * 3.0, v * 44.0); float rh = aHash(floor(rc));
          c += vec3(2.2, 0.16, 0.24) * step(0.9, rh) * smoothstep(0.34, 0.1, length(fract(rc) - 0.5)) * step(0.32, v) * (0.35 + 0.65 * uLit) * (0.7 + 0.3 * sin(uT * 2.0 + rh * 30.0));
          // (its arcade: a pointed arch in every bay, the red light behind it, bars of cane across that)
          float half_ = 0.34, spring = 0.4, rise = 0.11, ax_ = abs(bx);
          float inA = step(ax_, half_) * step(0.305, v) * step(v, spring + rise * sqrt(max(0.0, 1.0 - pow(ax_ / half_, 1.6))));
          float inO = step(ax_, half_ + 0.05) * step(0.3, v) * step(v, spring + 0.012 + (rise + 0.012) * sqrt(max(0.0, 1.0 - pow(ax_ / (half_ + 0.05), 1.6))));
          c = mix(c, vec3(0.012, 0.008, 0.008), inO);
          vec3 glow = mix(vec3(1.7, 0.16, 0.22), vec3(0.3, 0.02, 0.05), smoothstep(0.31, spring + rise, v)) * (0.25 + 0.75 * uLit);
          float bars = max(smoothstep(0.1, 0.05, abs(fract(bx * 4.0 + (v - 0.3) * 30.0) - 0.5)), smoothstep(0.1, 0.05, abs(fract(bx * 4.0 - (v - 0.3) * 30.0) - 0.5)));
          c = mix(c, mix(glow, vec3(0.012, 0.008, 0.008), bars), inA);
          if (uBreak > 0.0) c += vec3(2.3, 0.28, 0.36) * smoothstep(0.08, 0.0, n - gone);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    const sign = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2), markMat());
    for (const m of [sky, wall, sign]) { m.visible = false; m.frustumCulled = false; scene.add(m); }
    sky.renderOrder = -1; sign.renderOrder = 3;
    return { sky, wall, sign, uni };
  })();
  // (the light of its rose, fallen: a column of it, thin while it is only looking, whole when it falls)
  const gazes = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: clock },
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uA; uniform float uT; varying vec2 vU;
        void main() { float up = vU.y, s = 0.55 + 0.45 * sin(vU.x * 44.0 + uT * 7.0 + up * 26.0); float a = uA * (1.0 - smoothstep(0.0, 1.0, up)) * s + uA * 0.8 * exp(-up * 16.0); gl_FragColor = vec4(vec3(1.0, 0.15, 0.22) * a * 1.9, 1.0); }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m);
    return { m, on: false, t: 0, at: V(), struck: false };
  });
  /** The rose looks at a place; `follows`: at whoever he is against, and it goes with them until it is settled. */
  function gaze(p, follows = false) {
    const g = gazes.find((x) => !x.on); if (!g) return;
    g.on = true; g.t = 0; g.struck = false; g.set = false; g.follows = follows; g.at.copy(p).setY(ground(p.x, p.z)); g.m.position.copy(g.at); g.m.visible = true;
    g.mk = mark(g.at, GAZE.r, GAZE.tell, 0, 'disc');
    // (one that does not go with them is settled from the first)
    if (!follows) { g.set = true; lockMark(g.mk); say('pin', { p: g.at.clone() }); }
  }
  function gazesFrame(dt) {
    for (const g of gazes) {
      if (!g.on) continue;
      g.t += dt;
      // (it goes with them while it only looks; then it is settled, and stays: and that is heard)
      if (!g.set) {
        if (g.t >= GAZE.tell - LOCK.gaze) { g.set = true; lockMark(g.mk); say('pin', { p: g.at.clone() }); }
        else if (g.follows && phase === 'fight') { const T0 = tPos(); g.at.set(T0.x, ground(T0.x, T0.z), T0.z); g.m.position.copy(g.at); moveMark(g.mk, g.at); }
      }
      const k = clamp(g.t / GAZE.tell, 0, 1), after = g.t - GAZE.tell;
      if (!g.struck && g.t >= GAZE.tell) {
        g.struck = true;
        if (dom.on && phase === 'fight') {
          const hit = told('gaze', deal({ kind: 'blow', phenomenon: 'thicket', at: V(g.at.x, g.at.y + 0.8, g.at.z), r: GAZE.r - BODY, amount: GAZE.hurt, dir: V(0, 1, 0), push: 5, lift: 8, from: me, falloff: false }));
          const p = V(g.at.x, g.at.y + 0.6, g.at.z), near = Math.max(0, 1 - camera.position.distanceTo(p) / 30);
          petals(p, 22 + 10 * hit.length, 7, GAZE.r * 0.5); dust(g.at, 7, GAZE.r); say('slam', { p, big: 0.7 }); shake = Math.max(shake, (hit.length ? 0.7 : 0.4) * near); if (hit.length) instant(p, 0.07, 0.6, V(0, -1, 0));
        }
      }
      // (thin, and brightening, while it looks; all of it when it falls; then gone)
      const wide = g.struck ? GAZE.r * (1 - 0.3 * smooth(after, 0, 0.45)) : (g.set ? 0.3 : 0.1) + 0.16 * k;
      g.m.scale.set(wide, 64, wide); g.m.material.uniforms.uA.value = g.struck ? 1.6 * (1 - smooth(after, 0.05, 0.45)) : 0.25 + 0.5 * k * k;
      if (after > 0.5 || !dom.on) { g.on = false; g.m.visible = false; }
    }
  }
  // on: it is there (the hush before it, rising, standing, going); live: it stands
  const dom = { on: false, live: false, seen: 0, t: 0, C: V(), k: 0, dark: 0, fury: 0, next: 0, under: 0, broke: false, hits: 0, R: 1e9, look: 0, endAt: null };
  function domStart() {
    if (dom.on) return;
    dom.on = true; dom.live = false; dom.t = 0; dom.k = 0; dom.dark = 0; dom.next = 1.6; dom.under = 1.4; dom.broke = false; dom.hits = you.hits; dom.R = 1e9; dom.look = 1.4; dom.endAt = null;
    dom.C.copy(me.pos); dom.C.y = ground(me.pos.x, me.pos.z);
    garden.sky.scale.setScalar(SKY_R); garden.sky.position.copy(camera.position); garden.sky.visible = true; garden.wall.visible = false;
    garden.sign.position.set(dom.C.x, dom.C.y + 0.2, dom.C.z); garden.sign.scale.setScalar(0.01); garden.sign.visible = true; garden.sign.material.uniforms.uK.value = 0; garden.sign.material.uniforms.uIn.value = 0.72;
    garden.uni.uBreak.value = 0; garden.uni.uLit.value = 0; garden.uni.uK.value = 0;
    // (the day as it was, to be given back)
    for (const key of Object.keys(CRIMSON)) daylight[key] = air.uniforms[key].value.clone();
    say('charge', { p: me.pos.clone() }); shake = Math.max(shake, 0.6);
  }
  /** How far the day has gone crimson (0 to 1): the air, the light, the grass. */
  function crimson(k) { for (const key of Object.keys(CRIMSON)) if (daylight[key]) air.uniforms[key].value.copy(daylight[key]).lerp(crimsonC.setRGB(...CRIMSON[key]), k); }
  function domEnd() { if (dom.on) crimson(0); dom.on = dom.live = false; dom.k = 0; dom.dark = 0; garden.sky.visible = garden.wall.visible = garden.sign.visible = false; for (const g of gazes) { g.on = false; g.m.visible = false; } }
  function domFrame(dt) {
    if (!dom.on) return;
    dom.t += dt;
    const tRise = GARDEN.hush + GARDEN.rise;
    // (it stands until he is brought down, or goes: then it goes, from its crown down)
    if ((phase === 'fall' || phase === 'depart' || phase === 'idle') && dom.endAt === null) dom.endAt = dom.t;
    const breaking = dom.endAt !== null, bk = breaking ? clamp((dom.t - dom.endAt) / GARDEN.fall, 0, 1) : 0;
    dom.k = clamp((dom.t - GARDEN.hush) / GARDEN.rise, 0, 1);
    dom.live = dom.t > tRise && !breaking && phase === 'fight';
    gazesFrame(dt);
    const u = garden.uni; u.uK.value = ease(dom.k); u.uLit.value = clamp((dom.t - GARDEN.hush - GARDEN.rise * 0.5) / 1.6, 0, 1) * (1 - bk); u.uBreak.value = bk;
    // (its sky is wherever the eye is; its sign stays where he said its name)
    garden.sky.position.copy(camera.position);
    garden.sign.scale.setScalar(Math.max(0.01, 11 * ease(dom.k) * (1 - bk))); garden.sign.material.uniforms.uK.value = 0.5 + 0.5 * Math.sin(dom.t * 1.3);
    // (the day under it: all but out in the hush before it; then crimson, dim, and beating slowly)
    crimson(ease(dom.k) * (1 - smooth(bk, 0.1, 0.9)));
    const beat = 0.04 * Math.sin(dom.t * 2.4) * (dom.live ? 1 : 0);
    const want = dom.t < GARDEN.hush ? 0.72 : breaking ? 0.34 * (1 - smooth(bk, 0.2, 0.9)) : lerp(0.72, 0.34, smooth(dom.t, GARDEN.hush, tRise)) + beat;
    dom.dark += (want - dom.dark) * Math.min(1, dt * 6);
    if ((breaking && dom.t > dom.endAt + GARDEN.fall) || (phase !== 'fight' && phase !== 'fall' && phase !== 'depart')) { domEnd(); return; }
    // (petals adrift about whoever is under it: many as it rises, a few for as long as it stands)
    const e = camera.position, many = dom.t < tRise + 4 ? 40 : 13;
    for (let i = Math.floor(dt * many * dom.k * (1 - bk) + Math.random()); i > 0; i--) fx.spawn({ kind: 4, x: e.x + rnd(14), y: e.y + 1 + Math.random() * 8, z: e.z + rnd(14), vx: rnd(0.5), vy: -0.5 - 0.6 * Math.random(), vz: rnd(0.5), life: 2.5 + 2 * Math.random(), size: [0.09, 0.06], colour: Math.random() < 0.6 ? ROSE : BLOOD, alpha: 0.9, grav: -0.4, drag: 1 });
    if (breaking) {
      if (!dom.broke) { dom.broke = true; shake = Math.max(shake, 0.9); white = Math.max(white, 0.25); say('break', { p: dom.C.clone() }); }
      // (and it comes down as petals, all about them)
      for (let i = Math.floor(dt * 150 * (1 - bk) + Math.random()); i > 0; i--) { const az = Math.random() * TAU, rr = 44 * Math.sqrt(Math.random()); fx.spawn({ kind: 4, x: e.x + Math.cos(az) * rr, y: e.y + 4 + Math.random() * 26, z: e.z + Math.sin(az) * rr, vx: rnd(1), vy: -1.5 - 2 * Math.random(), vz: rnd(1), life: 2 + Math.random() * 1.5, size: [0.3, 0.2], colour: Math.random() < 0.6 ? ROSE : BLOOD, alpha: 0.9, grav: -1.5, drag: 0.6, spin: rnd(4) }); }
      return;
    }
    if (!dom.live) return;
    // (he is fed by whatever is torn in it)
    if (you.hits > dom.hits) { const n = you.hits - dom.hits; dom.hits = you.hits; if (foe === you && life < lifeMax) { life = Math.min(lifeMax, life + lifeMax * 0.005 * n); hud?.fed(true); later(0.3, () => hud?.fed(false)); for (const c of canes) c.glow = Math.max(c.glow, 0.8); } }
    // (its rose looks down: where they are, or where they are going; with the briar out as it will, sooner, and twice)
    dom.look -= dt;
    if (dom.look <= 0) {
      const wild = dom.fury || phase2, T0 = tPos(), v0 = tVel(V()); v0.y = 0;
      dom.look = (wild ? 2.3 : 3.7) * (0.8 + 0.4 * Math.random());
      gaze(V().copy(T0), true);
      if (wild) gaze(V(T0.x + rnd(7), T0.y, T0.z + rnd(7)));
    }
    // (out of its ground, again and again, of themselves: a great briar, a way off from them, that comes after them.
    // Two at once as he is first; with the briar out as it will, three, and sooner, for the rest of the fight)
    dom.under -= dt;
    if (dom.under <= 0) {
      dom.under = (phase2 ? 1.15 : 1.65) + 0.45 * Math.random();
      if (vines.filter((v) => v.on && (v.state === 'tell' || v.state === 'grow')).length < (phase2 ? 3 : 2)) { const T = tPos(), an = Math.random() * TAU, rr = 10 + 4 * Math.random(); vineUp(V(T.x + Math.sin(an) * rr, T.y, T.z + Math.cos(an) * rr)); }
    }
  }

  // ===================================================================================== whoever plays, in his briar
  const carry = { lean: new THREE.Quaternion(), want: new THREE.Quaternion(), k: 0, on: false, hold: 0 };
  let grabLock = false, heldP = null;
  // (and of Mahoraga: bound in his canes (`boundHim`), or himself in Mahoraga's hand (`inFist`))
  let boundHim = null, inFist = null, bindN = 0, fistN = 0, clashN = 0, choppedN = 0, cutN = 0;
  function dropHeld() {
    if (heldP) { if (heldP.held) heldP.release(me); heldP = null; } grabLock = false;
    if (boundHim) { if (boundHim.held) boundHim.release(me); boundHim = null; hud?.fed(false); }
    if (inFist) { if (inFist.clutching) inFist.unclutch(); inFist = null; hover = 0; floatH = 0; floating = false; }
  }
  /** Another like him, who can be held and can hold: Mahoraga, as one to be seized (his `prey`). Null: whoever plays, or none such. */
  const giant = () => (foe !== you && foe.alive && foe.prey && !foe.prey.felled ? foe.prey : null);
  /**
   * His club and Mahoraga's blade, each on its way to the other, meet: neither lands. Splinters and light, the canes
   * of the club thrown apart, the two of them driven back from one another. Not often. Says whether they met.
   */
  function met(p) {
    const him = giant();
    if (!him?.striking || (coolOf.clash ?? 0) > 0 || flatTo(foe) > 8.5) return false;
    coolOf.clash = 6; clashN++;
    const c = mid(V()).lerp(tMid(V()), 0.45), away = V(me.pos.x - foe.pos.x, 0, me.pos.z - foe.pos.z).normalize();
    for (let j = 0; j < 36; j++) { const a2 = Math.random() * TAU, u2 = Math.random() * 2 - 1, q2 = Math.sqrt(1 - u2 * u2), sp = 9 + 18 * Math.random(); fx.spawn({ kind: j % 3 ? 1 : 3, x: c.x, y: c.y, z: c.z, vx: Math.cos(a2) * q2 * sp, vy: u2 * sp + 3, vz: Math.sin(a2) * q2 * sp, life: 0.25 + 0.35 * Math.random(), size: j % 3 ? [0.08, 0.03] : [0.3, 0.06], colour: j % 4 ? [2.2, 0.5, 0.45] : [2.6, 2.3, 2.0], drag: 2, grav: -6 }); }
    splinters(c, 22, 13); petals(c, 26, 8, 0.6); instant(c, 0.09, 0.9); say('slam', { p: c.clone(), big: 1 }); say('hit', { p: c.clone() });
    shake = Math.max(shake, 0.7 * Math.max(0, 1 - camera.position.distanceTo(c) / 40));
    vel.addScaledVector(away, 14); vel.y = Math.max(vel.y, 2.5); grounded = false;
    him.parried?.(away.clone().negate());
    act = null; for (const cc of canes) free(cc); begin('flinch', { dur: 0.5 });
    return true;
  }

  // ===================================================================================== what is done to him
  function takes(h) {
    if (!me.alive || phase !== 'fight') return;
    let amount = h.amount ?? 0;
    if (h.kind === 'blow' || h.kind === 'shock') amount *= 7;
    if (amount > 3 && h.from) { const by = h.from.faction === 'player' ? you : entities.list.includes(h.from) ? h.from : null; if (by) { struckBy = by; struckAt = clockT; } }
    if (guard > 0) amount *= 0.2;
    life -= amount;
    // (brought to half: he is not brought lower; the briar comes as it will)
    if (!phase2 && life <= LIFE * 0.5) {
      life = LIFE * 0.5;
      if (act?.kind !== 'ascend') { dropHeld(); begin('ascend'); }
      return;
    }
    if (amount > 4) hitK = Math.min(1, hitK + 0.2 + amount / 400);
    // (struck hard enough as he has them, or as he kneels: he lets go, or it is broken)
    if (['devour', 'grab', 'skyward'].includes(act?.kind) && ['drag', 'bite', 'flail', 'hoist', 'jug', 'spike'].includes(act.stage)) { act.took = (act.took ?? 0) + amount; if (act.took > LETS_GO * (phase2 ? 1.4 : 1)) { const p = mid(V()); splinters(p, 16, 9); petals(p, 14, 5, 0.5); say('break', { p }); dropHeld(); begin('reel', { dur: 1.1 }); return; } }
    if (act?.kind === 'greatmaul' && act.stage === 'raise') { act.took = (act.took ?? 0) + amount; if (act.took > GREAT.breaks) { const p = mid(V()); splinters(p, 30, 12); petals(p, 30, 7, 0.8); darkWant = 0; say('break', { p }); shake = Math.max(shake, 0.7); begin('reel'); return; } }
    if (act?.kind === 'thicket' && act.stage === 'root') { act.took = (act.took ?? 0) + amount; if (act.took > THICK.breaks) { const p = mid(V()); splinters(p, 30, 12); petals(p, 30, 7, 0.8); for (const k of marks) { k.on = false; k.m.visible = false; } darkWant = 0; say('break', { p }); shake = Math.max(shake, 0.7); begin('reel'); return; } }
    // (he is light: what throws, moves him)
    if ((h.push > 0 || h.lift > 0) && h.dir && !['ascend', 'devour', 'grab', 'skyward', 'thicket', 'greatmaul', 'garden', 'pounce', 'maul', 'batter', 'rush'].includes(act?.kind)) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 0.6);
      if (h.lift > 6) { vel.y = Math.max(vel.y, h.lift * 0.55); grounded = false; }
      if ((h.push ?? 0) > 14 && (!act || ['lash', 'spear'].includes(act.kind))) begin('flinch');
    }
    if (amount > 60) say('hurt', { p: mid(), big: Math.min(1, amount / 600) });
    if (life <= 0) fall();
    // (hurt badly enough, and often enough, he is thrown clear of them by his canes)
    else if (amount > 240 && Math.random() < 0.35 && (!act || ['lash', 'spear', 'lashes'].includes(act.kind)) && (coolOf.backstep ?? 0) <= 0 && grounded && !phase2) { coolOf.backstep = 3; begin('backstep', { stage: 'start' }); }
  }
  /** A Cleave's sheet through him: it does not take him apart; it hurts, and petals come off him along it. */
  function sunder(sheet, kind = 'slash', amount = 480) {
    // (his great briars first: whatever of them the cut goes through is cut)
    const cuts = cutVines(sheet);
    return sunderHim(sheet, kind, amount) || cuts > 0;
  }
  function sunderHim(sheet, kind, amount) {
    if (!body || !me.alive || phase !== 'fight') return false;
    const n = sheet.n, eye = sheet.eye;
    const m = mid(V()).sub(eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.25, hi = Math.max(0, sheet.theta) + 0.25;
    if (along > sheet.reach + 4 || ang < lo || ang > hi) return false;
    if (Math.abs(n.dot(m)) > 1.0 * S) return false;
    takes({ kind, amount, at: eye.clone(), dir: m.clone().normalize(), push: 5 });
    if (!me.alive) return true;
    const c = mid(V()), across = V().crossVectors(n, m).normalize().multiplyScalar(0.7 * S);
    gash(c.clone().add(across), c.clone().sub(across), 1);
    return true;
  }
  function gash(a, b, deep = 0.5) {
    if (!me.alive || phase !== 'fight') return;
    for (let i = 0; i < 5; i++) petals(tmp.copy(a).lerp(b, Math.random()).clone(), 1, 3, 0.05);
    hitK = Math.min(1, hitK + 0.2 * deep);
  }
  let shrineAt = null, shrineR = 0, shrineFor = 0, shrineNext = 0;
  function shrineFrame(dt) {
    shrineFor -= dt;
    if (shrineFor <= 0 || !shrineAt || phase !== 'fight' || !me.alive) return;
    if (Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) > shrineR) return;
    shrineNext -= dt;
    if (shrineNext > 0) return;
    shrineNext = 0.18 + 0.1 * Math.random();
    takes({ kind: 'shrine', amount: 28 });
    const c = mid(V()), d = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(0.6 * S);
    gash(c.clone().add(d), c.clone().sub(d), 0.8);
  }

  // ===================================================================================== what he does
  function begin(kind, o = {}) { if (kind !== 'devour') dropHeld(); if (act) for (const c of canes) free(c); act = { kind, t: 0, s: 0, dur: o.dur ?? DUR[kind] ?? 1, done: {}, ...o }; lastAct = kind; }
  function standable(x, z) {
    if (world.ground(x, z) < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 8) return false;
    return !(ruin && ruin.touches(V(x, world.ground(x, z) + 1.2, z), 0.9));
  }
  /** A place to come down: 'behind' them as they face; 'near', before them; 'away', back from them. */
  function spot(to, out = V()) {
    const T = tPos();
    for (let i = 0; i < 10; i++) {
      const base = to === 'behind' ? tYaw() + Math.PI : Math.atan2(me.pos.x - T.x, me.pos.z - T.z);
      const a = base + [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.14][i] * (to === 'away' ? 0.6 : 1), d = to === 'away' ? 13 + Math.random() * 4 : to === 'behind' ? 3.2 : 2.8;
      const x = T.x + Math.sin(a) * d, z = T.z + Math.cos(a) * d;
      if (standable(x, z)) return out.set(x, ground(x, z), z);
    }
    return out.copy(me.pos);
  }
  function settleFeet() { for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.11 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); } }
  /** What his thorned hand strikes as it is swung: whoever is before him, within reach. */
  /**
   * A cut of his through Mahoraga, if it is Mahoraga he is against and near enough: the claws of his hand, at a slant
   * somewhere up him; or his canes swung level all round him, which is through the legs. Mahoraga is cut by it as he
   * is by a Cleave, and by Sister Lize's bident: in two while he knows nothing of the briar, and the part that is
   * still him comes on; then, as he learns it, only opened, less each time; and at the end not at all. Not twice in a
   * few seconds: he is to be seen whole between. Says whether it went through him.
   */
  function cutsHim(amount, level = false, within = 6) {
    const him = giant();
    if (!him?.cut || (coolOf.sever ?? 0) > 0 || flatTo(foe) > within) return false;
    const tall = foe.height ?? 4, eye = mid(V()), T2 = tMid(V());
    if (level) T2.y = eye.y + 0.1; else T2.y += rnd(0.28) * tall;
    const to = V().copy(T2).sub(eye), far = to.length(); to.divideScalar(Math.max(far, 1e-3));
    const side = V(to.z, 0, -to.x).normalize(), up = V().crossVectors(to, side).normalize(), roll = rnd(level ? 0.06 : 0.45);
    const along = side.multiplyScalar(Math.cos(roll)).addScaledVector(up, Math.sin(roll));
    const A = V().copy(T2).addScaledVector(along, -3.5), B = V().copy(T2).addScaledVector(along, 3.5);
    const e1 = A.sub(eye).normalize(), b1 = B.sub(eye).normalize(), n = V().crossVectors(e1, b1);
    if (n.lengthSq() < 1e-6) return false;
    n.normalize();
    const e2 = V().crossVectors(n, e1).normalize();
    if (!him.cut({ eye: eye.clone(), n, e1, e2, theta: Math.atan2(b1.dot(e2), b1.dot(e1)), reach: far + 3 }, 'briar', amount, me)) return false;
    coolOf.sever = 5.5; cutN++;
    petals(T2.clone(), 22, 8, 0.8); splinters(T2.clone(), 14, 12); say('hit', { p: T2.clone() }); instant(T2.clone(), 0.07, 0.85, along.clone());
    shake = Math.max(shake, 0.6 * Math.max(0, 1 - camera.position.distanceTo(T2) / 40));
    return true;
  }
  /** What his thorned hand strikes, or a cane up from under them: whoever is within the place that was marked (`r` to its rim, as it was drawn). */
  function strikeAt(at, r, hurt, push = 8, lift = 2) {
    const c = V(at.x, at.y + 1.1, at.z);
    const hit = told(act?.kind ?? 'hand', deal({ kind: 'blow', phenomenon: 'briar', at: c, r: Math.max(0.3, r - BODY), amount: hurt, dir: fwdOf(yaw, V()), push, lift, from: me, falloff: false }));
    if (hit.length) { petals(c, 10, 5, 0.4); splinters(c, 8, 9); shake = Math.max(shake, 0.4); say('hit', { p: c.clone() }); }
    if (ruin && ruin.touches(c, r * 0.6)) blastOwn(c.clone(), r, 0.6);
    return hit.length > 0;
  }
  /** A ring out along the ground from p, drawn as it goes: whoever stands in its way as it passes, on the ground, is struck; whoever is over it, having jumped, is not. */
  const shocks = [];
  function shock(p, far, speed, hurt) { const mk = mark(p, 1.2, far / speed + 0.05, 0.3); lockMark(mk); shocks.push({ p: p.clone(), r: 0.8, far, speed, hurt, hits: new Set(), mk }); }
  function shocksFrame(dt) {
    for (let i = shocks.length - 1; i >= 0; i--) {
      const s = shocks[i], r0 = s.r; s.r += s.speed * dt;
      sizeMark(s.mk, s.r + 0.4, Math.max(0, s.r - 0.5));
      for (const o of entities.list) {
        if (o === me || !o.alive || s.hits.has(o) || !entities.hostile(me, o)) continue;
        const d = Math.hypot(o.pos.x - s.p.x, o.pos.z - s.p.z);
        if (d >= r0 - 0.4 && d < s.r + 0.4) { s.hits.add(o); if (o.pos.y - ground(o.pos.x, o.pos.z) < SWEEP.over) { if (o === you) lastBlow = 'sweep'; o.takes({ kind: 'blow', phenomenon: 'briar', amount: s.hurt * MIGHT, at: s.p, dir: V(o.pos.x - s.p.x, 0, o.pos.z - s.p.z).normalize(), push: 9, lift: o === you ? 7 : 0, from: me }); petals(o.pos.clone().setY(o.pos.y + 0.6), 8, 5, 0.3); } }
      }
      if (s.r >= s.far) { offMark(s.mk); shocks.splice(i, 1); }
    }
  }
  /** Flung by his canes to a place: so fast, so high. */
  function fling(to, secs) {
    const dx = to.x - me.pos.x, dz = to.z - me.pos.z, dy = to.y - me.pos.y;
    vel.set(dx / secs, (dy + 0.5 * GRAV * secs * secs) / secs, dz / secs); grounded = false;
  }

  /** What next: by how far they are, what he has just done, and what waits. */
  function choose() {
    const d = flatTo(foe), k = life / lifeMax;
    // (his garden: once before he is brought to half, once after)
    if (!dom.on && dom.seen < 1 && (phase2 || k < 0.82)) { dom.seen = 1; begin('garden'); return; }
    // (as he is first, hurt, once: the Thicket. With the briar out as it will, brought low, once and again: the great blow)
    if (!phase2 && k < 0.64 && !thickSeen) { thickSeen = true; begin('thicket', { stage: 'root' }); return; }
    if (phase2 && ((k < 0.5 && rage === 0) || (k < 0.2 && rage === 1))) { rage++; begin('greatmaul', { stage: 'raise' }); return; }
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.3 : w]); };
    const mine = foe === you && !you.held && !you.felled;
    // (against Mahoraga: now and again, close by, Mahoraga has him in his hand, and it costs Mahoraga the arm; and a
    // cane sent for Mahoraga binds him where he stands, for as long as he has not learned to tear out of it)
    const him = giant(), binds = him && !him.held && !him.clutching ? 1 : 0;
    if (him && d < 7.5 && (coolOf.clutched ?? 0) <= 0 && grounded && Math.random() < 0.5 && him.clutch?.(me)) { coolOf.clutched = 20; begin('clutched', { dur: 99, air: true }); return; }
    if (phase2) {
      // (nothing of the ground: his hand, his club, a cane to take hold of them, and the air)
      if (d < 7) { can('claws', 5); can('maul', 3.4); can('batter', 3); can('skyward', mine ? 3.4 : 0); can('sweep', 1.2); can('grab', mine ? 1.6 : binds * 2.2); }
      else if (d < 16) { can('grab', mine ? 4.6 : binds * 3.6); can('lashes', 2.4); can('batter', d < 11.5 ? 2.6 : 0); can('maul', d < 11 ? 2.2 : 0); can('rush', 3.4); }
      else { can('grab', mine && d < 32 ? 5 : d < 26 ? binds * 3 : 0); can('rush', 4.6); can('lashes', d < 28 ? 1.2 : 0); }
      if (!opts.length) { begin(d < 7 ? 'claws' : 'rush', { stage: 'start' }); return; }
    } else {
      if (d < 6) { can('sweep', 3); can('lash', 1.6); can('lashes', 1.6); can('devour', mine ? 3 : 0); can('backstep', 1.8); }
      else if (d < 18) { can('lash', 3); can('lashes', 3.4); can('spear', 2.4); can('devour', mine ? 2.6 : 0); can('grab', binds * 2.6); can('pounce', 2.2); }
      else { can('spear', 3.2); can('pounce', 4.2); can('lashes', d < 28 ? 1.6 : 0); can('lash', d < 28 ? 1.2 : 0); can('devour', mine && d < 26 ? 1.4 : 0); }
      if (!opts.length) { begin(d < 22 ? 'lash' : 'spear'); return; }
    }
    let r = Math.random() * opts.reduce((s, o) => s + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    coolOf[pick] = COOL[pick] ?? 2;
    begin(pick, { stage: 'start' });
  }
  /** Whatever he is doing, with the briar out as it will: a cane that is free is thrown at them besides. */
  let ambT = 2;
  function ambient(dt) {
    if (!phase2 || ['ascend', 'thicket', 'devour', 'reel', 'garden'].includes(act?.kind)) return;
    ambT -= dt; if (ambT > 0) return;
    const d = flatTo(foe); ambT = 1.6 + 1.0 * Math.random();
    if (d < 22 && d > 1.5) whip(freeCane([4, 5]), () => lead(0.3, 0.6), { tell: 0.55, hurt: 7, push: 5, lift: 1 });
  }
  /**
   * The ground is his the whole fight, without a pause, whatever else he is doing (as the king's treasury is the
   * king's: king.js, `ambient`; but gentler): every second or so a round is marked near them, or under them, or where
   * they are going, and a slight briar comes up out of it.
   */
  let sproutT = 2.5;
  function sprouts(dt) {
    if (['ascend', 'reel', 'garden', 'clutched'].includes(act?.kind) || (foe === you && (you.felled || you.held))) return;
    sproutT -= dt; if (sproutT > 0) return;
    sproutT = (phase2 ? SPROUT.every2 : SPROUT.every) * (0.7 + 0.6 * Math.random());
    const T = tPos(), v0 = tVel(V()), r = Math.random(), an = Math.random() * TAU, off = r < 0.3 ? 0 : 2.2 + 4.5 * Math.random(), k = r < 0.3 ? 0.5 : r < 0.5 ? 0.9 : 0;
    const p = V(T.x + v0.x * k + Math.sin(an) * off * (k ? 0.4 : 1), 0, T.z + v0.z * k + Math.cos(an) * off * (k ? 0.4 : 1));
    if (Math.hypot(p.x - me.pos.x, p.z - me.pos.z) > 2.5) vineUp(p, { burst: SPROUT.r, tell: SPROUT.tell, hurt: SPROUT.hurt });
  }
  /** (He is no quicker under his garden than out of it, now that it stands the whole fight: what he does is to be seen coming.) */
  const haste = () => 1;
  /** Canes that are free, taken in hand to be bound into one: so many of them, these first. */
  const takeSome = (first, n) => { const out = []; for (const i of first) { if (out.length >= n) break; const c = canes[i]; if (i < Math.min(canesN, ARMS) && c.shown > 0.7 && !c.job) out.push(take(c)); } return out; };
  /** Those canes, bound into one club, its head at `tip`. */
  const bound = (list, tip, { rate = 14, club = 1, th = 1.5, glow = 1, bow = null, straight = 0.8, len = 0 } = {}) => list.forEach((c, k) => { c.tip.copy(tip); c.bind = { k, n: list.length }; c.club = club; c.thick = th; c.rate = rate; c.straight = straight; c.glowWant = glow; c.lenWant = len || c.root.distanceTo(tip) * 1.12 + 0.5; if (bow) c.bow.copy(bow); });
  /** His club lands at p: whoever is within `r` (m) is struck and thrown away from him, a long way. Nothing comes out of the ground: only dust. */
  function blow(p, r, { hurt = 20, push = 26, lift = 9, dir = null } = {}) {
    if (met(p)) return false;
    const out = dir ?? V(p.x - me.pos.x, 0, p.z - me.pos.z).normalize();
    const hit = told(act?.kind ?? 'club', deal({ kind: 'blow', phenomenon: 'briar', at: V(p.x, p.y + 0.6, p.z), r, amount: hurt, dir: out, push, lift, from: me, falloff: false }));
    dust(p, Math.round(8 + 3 * r), r * 1.2); petals(V(p.x, p.y + 0.6, p.z), 14 + hit.length * 10, 6, r * 0.4); splinters(V(p.x, p.y + 0.4, p.z), 12, 10);
    if (ruin) blastOwn(V(p.x, p.y + 0.8, p.z), r, 0.9);
    const near = Math.max(0, 1 - camera.position.distanceTo(p) / 34);
    shake = Math.max(shake, (hit.length ? 1 : 0.75) * near); instant(V(p.x, p.y + 1, p.z), hit.length ? 0.12 : 0.07, hit.length ? 1 : 0.6, out.clone()); say('slam', { p: p.clone(), big: Math.min(1.5, r / 2.6) });
    return hit.length > 0;
  }

  function actFrame(dt) {
    const a = act, hs = haste(); a.t += dt * hs; a.s += dt * hs;
    const T = tPos(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length(), tx = toT.x, tz = toT.z;
    const once = (key, sec) => { if (a.t >= sec && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 6) => { yaw += wrap(Math.atan2(tx, tz) - yaw) * Math.min(1, dt * rate); };
    const end = (idle = 0.08) => { dropHeld(); for (const c of canes) free(c); act = null; idleFor = idle; };
    const to = (stage) => { a.stage = stage; a.s = 0; };
    emberWant = Math.max(emberWant, phase2 ? 1 : 0.4);
    for (const c of canes) if (c.job?.kind === 'held') { c.under = false; c.bow.set(0, 0, 0); c.thick = 1; c.straight = 0; c.curl = 0; c.bind = null; c.club = 0; }
    switch (a.kind) {
      case 'flinch': { W.chest = [-14, 0, 8]; W.head = [-12, 0, 0]; if (a.t >= a.dur) end(0.1); break; }
      case 'clutched': {
        // Mahoraga has him: his hand closed on him, and he lifted in it before that face, his arms held to his sides,
        // his feet off the ground. The briar will not be held: it comes out of him between the fingers, every cane
        // of it, alight; and then they go round the forearm and draw tight, a bite with each turn, thorns in and
        // through; and the arm is off at the elbow. He drops out of what is left of the hand, is thrown clear by his
        // canes, and is down on his feet a way off. (If he is let go before, or Mahoraga is made to, he is only out of it.)
        if (!a.stage) inFist = giant();
        const him = inFist, has = Boolean(him?.clutching), F = has ? him.fist : null;
        if (!a.stage) { a.stage = 'caught'; fistN++; a.n = 0; a.next = 0; grounded = false; hover = 1; hoverY = me.pos.y; vel.set(0, 0, 0); a.away = V(me.pos.x - foe.pos.x, 0, me.pos.z - foe.pos.z).normalize(); a.cs = canes.filter((cc) => cc.i < Math.min(canesN, ARMS) && cc.shown > 0.5 && !cc.job).map(take); say('hurt', { p: mid(V()), big: 0.6 }); }
        if (a.stage !== 'off' && !has) { a.stage = 'off'; a.s = 0; a.torn = false; }
        if (a.stage !== 'off') {
          // (he is where the hand is: his middle in it; facing him)
          const want = tmp3.copy(F).setY(F.y - 1.0 * S);
          me.pos.lerp(want, Math.min(1, dt * (a.stage === 'caught' ? 9 : 30))); hoverY = me.pos.y; vel.set(0, 0, 0); grounded = false; hover = 1;
          yaw += wrap(Math.atan2(foe.pos.x - me.pos.x, foe.pos.z - me.pos.z) - yaw) * Math.min(1, dt * 12);
          a.away.set(me.pos.x - foe.pos.x, 0, me.pos.z - foe.pos.z); if (a.away.lengthSq() > 1e-4) a.away.normalize();
          // (the hand closing on him: it takes from him, a little, all the while)
          takes({ kind: 'crush', amount: 110 * dt, from: foe });
          if (act !== a) break;
        }
        if (a.stage === 'caught' || a.stage === 'held') {
          // (held to his sides, his head thrown back; he strains in it, and the briar comes out between the fingers)
          const st = Math.sin(a.s * 23) * smooth(a.s, 0.3, 0.7), hot = smooth(a.s, 0.4, 1.4);
          snap = 16; W.hips = [0.012 * st, 0, 0]; W.chest = [-12 + 3 * st, 5 * st, 0]; W.head = [-24 + 4 * st, 9 * st, 0];
          W.armL = { at: [0.19, 0.84, 0.03], bend: [0.3, -0.2, -1] }; W.armR = { at: [-0.19, 0.84, 0.03], bend: [-0.3, -0.2, -1] };
          a.cs.forEach((cc, q) => {
            const ang = (q / a.cs.length) * TAU + 0.5 * Math.sin(a.s * 2 + q), up = 0.3 + 0.5 * Math.sin(q * 1.9), out = lerp(0.6, 3.2 + 0.5 * (q % 3), hot) + 0.15 * st;
            cc.tip.set(F.x + Math.cos(ang) * out, F.y + up * out * 0.6, F.z + Math.sin(ang) * out); cc.straight = 0.9; cc.rate = 26; cc.thick = 1.1 + 0.3 * hot; cc.glowWant = hot; cc.lenWant = cc.root.distanceTo(cc.tip) * 1.1 + 0.4; cc.under = false; cc.bow.set(0, 0, 0);
          });
          if (Math.random() < dt * (6 + 30 * hot)) { petals(V(F.x + rnd(0.5), F.y + rnd(0.5), F.z + rnd(0.5)), 2, 4, 0.2); if (hot > 0.4) splinters(V(F.x + rnd(0.4), F.y + rnd(0.4), F.z + rnd(0.4)), 2, 6); }
          if (hot > 0.3 && Math.random() < dt * 9) him.of?.takes({ kind: 'blow', phenomenon: 'briar', amount: 1.6 * MIGHT, at: F.clone(), from: me });
          if (a.stage === 'caught' && a.s > 0.5) { a.stage = 'held'; say('tell', { p: F.clone() }); }
          if (a.s > 1.5) { a.stage = 'rend'; a.s = 0; a.next = 0; instant(F, 0.06, 0.8); say('erupt', { p: F.clone(), big: 1 }); }
        } else if (a.stage === 'rend') {
          // (round the forearm, and round: a bite with each turn, from the hand back toward the elbow)
          const N = 6, each = lerp(0.16, 0.09, clamp(a.n / N, 0, 1)), th = a.s * 26;
          snap = 40; W.chest = [8, 22 * Math.sin(th * 0.5), 0]; W.head = [10, 0, 0];
          W.armL = { at: [0.3, 1.25, 0.45], bend: [1, -0.6, -0.2] }; W.armR = { at: [-0.3, 1.25, 0.45], bend: [-1, -0.6, -0.2] }; handAsk.R = { kind: 'palm', dir: [0, 0, 1] }; handAsk.L = { kind: 'palm', dir: [0, 0, 1] };
          const E = tmp2.copy(F).addScaledVector(a.away, 0.2 + 0.3 * a.n).setY(F.y - 0.1 - 0.12 * a.n);
          a.cs.forEach((cc, q) => { const ang = th * (q % 2 ? 1 : -1) + (q / a.cs.length) * TAU, r = 0.62 + 0.1 * Math.sin(th + q); cc.tip.set(E.x + Math.cos(ang) * r, E.y + 0.5 * Math.sin(ang * 0.5 + q), E.z + Math.sin(ang) * r); cc.straight = 0.4; cc.rate = 44; cc.thick = 1.35; cc.glowWant = 1; cc.lenWant = cc.root.distanceTo(cc.tip) * 1.25 + 1.2; cc.under = false; });
          a.next -= dt;
          if (a.next <= 0 && a.n < N) {
            a.next = each; a.n++;
            const p = E.clone(); splinters(p, 10, 11); petals(p, 10, 7, 0.4); say('lash', { p, big: 0.7 });
            shake = Math.max(shake, (0.2 + 0.04 * a.n) * Math.max(0, 1 - camera.position.distanceTo(p) / 40));
            for (let j = 0; j < 8; j++) { const a2 = Math.random() * TAU, sp = 6 + 10 * Math.random(); fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: Math.cos(a2) * sp, vy: 1 + 5 * Math.random(), vz: Math.sin(a2) * sp, life: 0.7 + 0.5 * Math.random(), size: [0.12, 0.08], colour: BLOOD, alpha: 0.95, grav: -8, drag: 1 }); }
            him.of?.takes({ kind: 'blow', phenomenon: 'briar', amount: 7 * MIGHT, at: p, from: me });
            if (a.n === 3 || a.n === 5) instant(p, 0.05, 0.85);
          }
          if (a.n >= N && a.next <= 0) {
            // (and it is off)
            const p = E.clone(); splinters(p, 28, 14); petals(p, 44, 9, 0.8); instant(p, 0.14, 1); say('slam', { p, big: 1.2 }); say('erupt', { p, big: 1 });
            shake = Math.max(shake, 0.8 * Math.max(0, 1 - camera.position.distanceTo(p) / 50));
            him.of?.takes({ kind: 'blow', phenomenon: 'briar', amount: 54 * MIGHT, at: p, from: me });
            if (him.clutching) him.unclutch(a.away.clone());
            a.stage = 'off'; a.s = 0; a.torn = true;
          }
        } else {
          // (out of the hand: his canes throw him clear, over and down, and he is on his feet a way off)
          if (!a.off) {
            a.off = true; a.s = 0; inFist = null; a.p0 = me.pos.clone();
            a.p1 = V(me.pos.x + a.away.x * 7, 0, me.pos.z + a.away.z * 7); a.p1.y = ground(a.p1.x, a.p1.z); a.len = clamp(0.4 + (a.p0.y - a.p1.y) * 0.035, 0.4, 0.75);
            petals(mid(V()), 14, 6, 0.5); say('lash', { p: me.pos.clone(), big: 0.8 });
          }
          const k2 = Math.min(1, a.s / a.len);
          me.pos.lerpVectors(a.p0, a.p1, k2); me.pos.y = lerp(a.p0.y, a.p1.y, k2 * k2) + 1.1 * Math.sin(Math.PI * Math.min(1, k2 * 1.5)) * (1 - k2); hoverY = me.pos.y; vel.set(0, 0, 0);
          yaw = Math.atan2(-a.away.x, -a.away.z);
          a.cs.forEach((cc, q) => { bodyAt(q % 2 ? -1.6 - 0.3 * q : 1.6 + 0.3 * q, 0.3 - 1.2 * (1 - k2), -1.4, cc.tip); cc.rate = 16; cc.lenWant = 3.6; cc.straight = 0.3; cc.glowWant = a.torn ? 0.8 * (1 - k2) : 0.2; });
          W.chest = [14, 0, 0]; W.head = [-8, 0, 0];
          if (k2 >= 1) { a.air = false; hover = 0; floatH = 0; floating = false; grounded = true; me.pos.copy(a.p1); dust(me.pos.clone(), 6, 1.6); say('land', { p: me.pos.clone(), big: 0.5 }); coolOf.grab = Math.max(coolOf.grab ?? 0, 2); end(0.35); }
        }
        if (act === a && a.t > 9) { if (him?.clutching) him.unclutch(); a.air = false; hover = 0; floatH = 0; floating = false; end(0.2); }
        break;
      }
      case 'reel': {
        // (what he held is broken: he is down on a knee, and is a while getting up)
        const k = smooth(a.t, 0, 0.25) * (1 - smooth(a.t, a.dur - 0.5, a.dur));
        sunk = 0.42 * k; W.chest = [30 * k, 0, 8 * k]; W.head = [22 * k, 0, 0]; W.armL = { at: [0.3, 0.6, 0.35], bend: [1, -0.4, 0] }; W.armR = { at: [-0.28, 0.75, 0.3], bend: [-1, -0.4, 0] };
        if (a.t >= a.dur) end(0.2);
        break;
      }
      // ---- a cane, thrown at them ----
      case 'lash': {
        faceT(7);
        if (once('go', 0.04)) whip(freeCane([0, 1]), () => lead(0.25, 0.7), { tell: 0.55 });
        W.chest = [4, 8 * Math.sin(a.t * 6), 0]; W.head = [phase2 ? -14 : 4, 0, 0];
        if (a.t >= a.dur) end();
        break;
      }
      // ---- three of them, or five: each from another side, to where they are, where they are going, and where they would go to be out of it ----
      case 'lashes': {
        if (!a.done.rouse) { a.done.rouse = true; rouseVines(); }
        faceT(7);
        const n = a.n ??= phase2 ? 5 : 3, gap = phase2 ? 0.22 : 0.28;
        a.i ??= 0;
        if (a.i < n && a.t >= 0.05 + a.i * gap) {
          const i = a.i++, off = [0, 1.7, -1.7, 0.8, -0.8][i % 5];
          whip(freeCane([i % canesN]), () => lead(0.3, i % 2 ? 1 : 0.5).addScaledVector(leftOf(Math.atan2(tx, tz), V()), off), { tell: i ? 0.5 : 0.55, hurt: 9 });
        }
        W.chest = [6, 10 * Math.sin(a.t * 9), 0]; W.spine = [4, 0, 0];
        if (a.t >= 0.05 + n * gap + 0.75) end();
        break;
      }
      // ---- into the ground, and up under them ----
      case 'spear': {
        faceT(7);
        const k = smooth(a.t, 0, 0.22);
        sunk = 0.12 * k; W.chest = [14 * k, 0, 0]; W.head = [16 * k, 0, 0];
        if (!phase2) { W.armR = { at: [-0.2, lerp(1.1, 0.75, k), 0.4], bend: [-1, -0.6, 0] }; handAsk.R = { kind: 'palm', dir: [0, -1, 0.1] }; }
        if (once('go', 0.05)) {
          const v = tVel(V()); v.y = 0; const n = phase2 ? 3 : 1;
          for (let i = 0; i < n; i++) spear(freeCane([2, 3]), V().copy(T).addScaledVector(v, 0.45 + 0.4 * i), { tell: 0.78 + 0.2 * i });
        }
        if (a.t >= a.dur + (phase2 ? 0.4 : 0)) end();
        break;
      }
      // ---- round him, low: to be jumped. How far it will reach is marked about him as he gathers; then a ring goes out along the ground, and is seen going ----
      case 'sweep': {
        const tell = 0.6, R = SWEEP.far * 0.8;
        if (once('take', 0)) { a.c = [take(freeCane([2])), take(freeCane([3]))].filter(Boolean); a.mk = mark(me.pos, SWEEP.far, tell + 0.05, SWEEP.far - 1.1); say('tell', { p: me.pos.clone() }); }
        if (a.t < tell) {
          faceT(5); const k = smooth(a.t, 0, tell);
          sunk = 0.3 * k; W.chest = [20 * k, 0, 0];
          a.c.forEach((c, i) => { bodyAt(i ? -1.6 : 1.6, 0.5, -1.8, c.tip); c.rate = 10; c.lenWant = 4; c.glowWant = k; });
          if (a.t >= tell - 0.3) lockMark(a.mk);
        } else {
          const u = (a.t - tell) / 0.5, ang = yaw + Math.PI + u * TAU * 1.05;
          sunk = 0.3 * (1 - smooth(u, 0.6, 1.2));
          a.c.forEach((c, i) => { const an = ang + i * Math.PI; c.tip.set(me.pos.x + Math.sin(an) * R, 0, me.pos.z + Math.cos(an) * R); c.tip.y = ground(c.tip.x, c.tip.z) + 0.4; c.straight = 1; c.rate = 30; c.lenWant = R + 1.2; c.glowWant = u < 1 ? 1 : 0; c.thick = 1.15; if (u < 1 && Math.random() < dt * 40) { petals(tipOf(c), 1, 2, 0.2); dust(tipOf(c), 1, 0.6); } });
          if (once('ring', tell)) { cutsHim(15, true, SWEEP.far); shock(me.pos, SWEEP.far, SWEEP.speed, 10); say('sweep', { p: me.pos.clone() }); shake = Math.max(shake, 0.3); }
          yaw += dt * 5 * (u < 1 ? 1 : 0);
        }
        if (a.t >= tell + 0.75) end();
        break;
      }
      // ---- thrown clear of them by his canes; one of them thrown at them as he goes ----
      case 'backstep': {
        if (a.stage === 'start') { faceT(20); fwdOf(yaw, fwd); vel.set(-fwd.x * 13, 6.5, -fwd.z * 13); grounded = false; whip(freeCane([0, 1]), () => lead(0.3, 0.6), { tell: 0.5, hurt: 8 }); say('leap', { p: me.pos.clone() }); to('air'); }
        else { faceT(8); W.chest = [-10, 0, 0]; if ((grounded && a.s > 0.15) || a.s > 1.4) end(0.15); }
        break;
      }
      // ---- his canes set in the ground, and he is thrown: he comes down on them, where it was marked. The mark goes with them as he gathers, and is settled as he leaves the ground ----
      case 'pounce': {
        const crouch = 0.45;
        if (a.stage === 'start') { a.c = [take(freeCane([2])), take(freeCane([3]))].filter(Boolean); a.land = V(); a.mk = null; say('tell', { p: me.pos.clone() }); to('crouch'); }
        if (a.stage === 'crouch') {
          faceT(8); const k = smooth(a.s, 0, 0.3);
          sunk = 0.45 * k; W.chest = [26 * k, 0, 0]; W.head = [-16 * k, 0, 0];
          a.c.forEach((c, i) => { bodyAt(i ? -1.1 : 1.1, -1.2, 0.3, c.tip); c.under = true; c.rate = 16; c.lenWant = 3.2; c.glowWant = k; });
          if (standable(T.x, T.z)) a.land.set(T.x, ground(T.x, T.z), T.z); else spot('near', a.land);
          a.mk ??= mark(a.land, POUNCE.r, crouch + 0.8, 0, 'disc'); moveMark(a.mk, a.land);
          if (a.s >= crouch) { const far = Math.hypot(a.land.x - me.pos.x, a.land.z - me.pos.z), secs = clamp(far / 22, 0.65, 1.1); lockMark(a.mk, secs); fling(a.land, secs); a.secs = secs; for (const c of a.c) free(c); dust(me.pos, 6, 1.5); say('leap', { p: me.pos.clone() }); sunk = 0; to('fly'); }
        } else if (a.stage === 'fly') {
          yaw += wrap(Math.atan2(vel.x, vel.z) - yaw) * Math.min(1, dt * 10);
          const u = clamp(a.s / a.secs, 0, 1);
          W.chest = [lerp(-20, 40, u), 0, 0]; W.head = [-20, 0, 0]; W.armR = { at: [-0.4, 1.7, 0.2], bend: [-1, 0.2, -0.5] }; W.armL = { at: [0.4, 1.7, 0.2], bend: [1, 0.2, -0.5] };
          for (const c of canes) if (!c.job && c.i < 4) { c.bow.set(0, 1.5, 0); }
          if ((grounded && a.s > 0.2) || a.s > 1.6) {
            // (what is struck is whoever is within what was marked, wherever he himself has come down)
            blow(a.land.clone(), POUNCE.r - BODY, { hurt: 16, push: 11, lift: 7 }); instant(mid(V()), 0.07, 0.7, V(0, -1, 0));
            for (const i of [0, 1]) whip(freeCane([i]), () => tMid(V()), { tell: 0.5, hurt: 8 });
            to('land');
          }
        } else { faceT(6); const k = 1 - smooth(a.s, 0.1, 0.45); sunk = 0.4 * k; W.chest = [24 * k, 0, 0]; if (a.s > 0.75) { if (phase2 && d < 4.5 && Math.random() < 0.7) { begin('claws', { stage: 'start' }); break; } end(0.1); } }
        break;
      }
      // ---- his thorned hand: three strokes, or five, each from another side and each sooner than the last; and then two
      // canes at once. Each stroke: where his hand will come down is marked, on them, as far as a step and his arm reach;
      // the mark goes with them, and is settled `LOCK.claw` before the stroke: from there he does not turn ----
      case 'claws': {
        if (a.stage === 'start') { a.n = 3 + Math.floor(Math.random() * 3); a.i = 0; a.gap = 0.5; a.at = V(); a.mk = null; to('wind'); }
        const right = a.i % 2 === 0, sx = right ? -1 : 1, arm = right ? 'armR' : 'armL', hi = a.i % 3 === 2;
        if (a.stage === 'wind') {
          const wind = a.i === 0 ? 0.62 : a.gap; snap = 22;
          W[arm] = { at: [sx * 0.62, hi ? 1.85 : 1.35, -0.12], bend: [sx, 0.1, -0.7] }; W.chest = [hi ? -10 : 6, sx * 26, 0]; W.hipTurn = [0, sx * 10, 0];
          if (a.i === 0) for (const o of canes) if (!o.job && o.i < Math.min(canesN, ARMS)) o.glowWant = smooth(a.s, 0, 0.3);
          if (a.s < wind - LOCK.claw || !a.mk) { faceT(12); const far = Math.min(d, CLAW.step + 1.3), dd = d || 1; a.at.set(me.pos.x + (tx / dd) * far, 0, me.pos.z + (tz / dd) * far); a.at.y = ground(a.at.x, a.at.z); a.mk ??= mark(a.at, CLAW.r, wind + 0.08, 0, 'disc'); moveMark(a.mk, a.at); }
          else lockMark(a.mk);
          if (a.s >= wind) { const gx = a.at.x - me.pos.x, gz = a.at.z - me.pos.z, far = Math.hypot(gx, gz) || 1, go = Math.max(0, far - 1.3) / 0.12; vel.x = (gx / far) * go; vel.z = (gz / far) * go; say('swing', { p: mid(), big: 0.5 + 0.1 * a.i }); to('cut'); }
        } else if (a.stage === 'cut') {
          snap = 46;
          W[arm] = { at: [-sx * 0.36, hi ? 0.7 : 1.05, 0.66], bend: [sx, -0.5, 0.2] }; W.chest = [hi ? 26 : 12, -sx * 30, 0]; W.hipTurn = [0, -sx * 12, 0];
          if (!a.done['hit' + a.i] && a.s > 0.08) { a.done['hit' + a.i] = true; if (!(hi && cutsHim(11, false, 5.5))) strikeAt(a.at, CLAW.r, 8 + (hi ? 3 : 0), 7, hi ? 5 : 2); if (a.i % 3 === 2) body.ghost(); a.mk = null; }
          if (a.s >= 0.17) { a.i++; a.gap = Math.max(LOCK.claw + 0.04, a.gap * 0.9); if (a.i >= a.n) to('breath'); else to('wind'); }
        } else if (a.stage === 'breath') {
          faceT(9); snap = 12; W.chest = [18, 0, 0]; sunk = 0.2;
          if (a.s > 0.26) { if (d < 7.5) { begin(Math.random() < 0.55 ? 'maul' : 'batter', { stage: 'start', quick: true }); break; } for (const i of [0, 1]) whip(freeCane([i]), () => tMid(V()), { tell: 0.5, hurt: 12, push: 14, lift: 5 }); to('last'); }
        } else { faceT(4); W.chest = [-8, 0, 0]; if (a.s > 0.95) end(0.12); }
        break;
      }
      // ---- a cane goes out for them (from far off, with the briar out as it will); if it has them: it draws them in to
      // his hands, and he feeds, and is mended, and throws them from him; or it whirls them about him and beats them on
      // the ground twice before it lets go; or it draws them up into the air, and he goes after them. And, from close
      // by, a cane up from under them does the same ----
      case 'devour': case 'grab': case 'skyward': {
        const Pl = you, w = theirWalker;
        if (a.stage === 'start') {
          a.c = take(freeCane(a.kind === 'skyward' ? [2, 3, 0, 1] : [0, 1])); if (!a.c) { end(); break; }
          say('tell', { p: me.pos.clone() }); to(a.kind === 'skyward' ? 'crouch' : 'reach');
        }
        const c = a.c;
        const has = () => { lastBlow = a.kind; heldP = Pl; grabLock = true; a.p0 = Pl.pos.clone(); petals(tMid(V()), 12, 5, 0.4); say('bound', { p: tMid(V()) }); shake = Math.max(shake, 0.4); };
        const holdCane = (th = 1.2) => { c.tip.copy(w.feet).setY(w.feet.y + 1.0); c.straight = 1; c.rate = 44; c.lenWant = c.root.distanceTo(c.tip) * 1.05 + 0.3; c.glowWant = 1; c.thick = th; };
        const keep = (at, rate = 30) => { w.feet.lerp(at, Math.min(1, dt * rate)); w.vel.set(0, 0, 0); w.grounded = false; };
        const lie = (x, y, z) => { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(x, y, z).normalize()); };
        if (a.stage === 'reach') {
          // (every cane spread wide, alight: this is the one to be out of the way of)
          faceT(9); const k = smooth(a.s, 0, 0.5);
          W.armL = { at: [0.5, 1.2, 0.2], bend: [1, -0.4, -0.4] }; W.armR = { at: [-0.5, 1.2, 0.2], bend: [-1, -0.4, -0.4] }; W.head = [-12 * k, 0, 0]; W.chest = [-6 * k, 0, 0];
          handAsk.R = { kind: 'palm', dir: [0, 0.2, 1] }; handAsk.L = { kind: 'palm', dir: [0, 0.2, 1] };
          for (const o of canes) if (!o.job && o.i < Math.min(canesN, ARMS)) { o.glowWant = k; o.bow.set(0, 1.4, 0); }
          bodyAt(c.i % 2 ? -1.4 : 1.4, 3.1, -1.6, c.tip); c.rate = 10; c.lenWant = 4; c.glowWant = 0.4 + 0.6 * k; c.bow.set(0, 1, 0);
          // (where it will come is marked under them; the mark goes with them, and is settled `LOCK.grab` before the
          // cane is thrown: then it stays, and so can be left)
          const reachFor = 0.8, lockAt = reachFor - LOCK.grab;
          if (a.s < lockAt || !a.mk) { a.aim = lead(0.2, 0.55); a.mk ??= mark(a.aim, GRAB.r, reachFor + 0.12, 0, 'disc'); moveMark(a.mk, a.aim); } else lockMark(a.mk);
          if (a.s >= reachFor) { say('lash', { p: mid(), big: 1 }); to('shoot'); }
        } else if (a.stage === 'shoot') {
          // (it is there in a moment; whoever is within the place that was marked, it has)
          c.tip.copy(a.aim); c.straight = 1; c.rate = 44; c.lenWant = c.root.distanceTo(a.aim) * 1.08 + 0.4; c.glowWant = 1;
          if (a.s >= 0.12) {
            const there = Math.hypot(T.x - a.aim.x, T.z - a.aim.z) < GRAB.r - 0.07 && Math.abs(T.y + 1 - a.aim.y) < 2.4;
            if (foe === Pl && there && Pl.hold(me)) { has(); const r = Math.random(); to(a.kind === 'devour' ? 'drag' : (a.then ?? (r < 0.42 ? 'flail' : r < 0.76 ? 'hoist' : 'drag'))); }
            // (Mahoraga: he is not taken up, he is too great for it: he is bound where he stands)
            else if (giant() && tipOf(c).distanceTo(tMid(tmp2)) < 3.2 && giant().hold(me, 'briar')) { boundHim = giant(); bindN++; petals(tMid(V()), 18, 6, 0.8); say('bound', { p: tMid(V()) }); shake = Math.max(shake, 0.3 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 40)); to('bind'); }
            else { petals(tipOf(c), 6, 4, 0.3); to('miss'); }
          }
        } else if (a.stage === 'miss') { c.rate = 8; c.glowWant = 0; if (a.s > 0.4) end(0.2); }
        else if (a.stage === 'bind') {
          // Mahoraga bound: the cane that took him, and two more after it, go round him and round, arms and body, and
          // draw tight; and through them Ansel feeds, and is mended, and it takes from Mahoraga, who learns it as he
          // learns all of it: so that he is held the less long each time, and at the last not at all. When he tears
          // out of them they burst, and Ansel is thrown back a step by it.
          faceT(8);
          const him = boundHim, held = Boolean(him?.held), H = foe.height ?? 4, k = smooth(a.s, 0, 0.5);
          a.cs ??= [c, ...takeSome([2, 3, 0, 1, 4, 5].filter((i) => i !== c.i), 2)];
          a.cs.forEach((cc, q) => {
            const ang = a.s * (2.4 + 0.5 * q) * (q % 2 ? -1 : 1) + q * 2.1, r = lerp(2.2, 0.75 + 0.2 * q, k), y = H * (0.3 + 0.2 * q) + 0.25 * Math.sin(a.s * 3 + q);
            cc.tip.set(foe.pos.x + Math.cos(ang) * r, foe.pos.y + y, foe.pos.z + Math.sin(ang) * r); cc.straight = 0.55; cc.rate = 34; cc.thick = 1.8; cc.under = false;
            cc.lenWant = cc.root.distanceTo(cc.tip) * 1.18 + 1.4; cc.glowWant = 0.55 + 0.45 * Math.sin(a.s * 9 + q * 2); cc.bow.set(0, 0.6, 0);
          });
          // (he draws on them, leaning back, his hands closed before him)
          sunk = 0.12 * k; snap = 10; W.chest = [-14 * k, 0, 0]; W.head = [-18 * k, 0, 0]; W.armL = { at: [0.26, 1.15, 0.42], bend: [1, -0.5, -0.3] }; W.armR = { at: [-0.26, 1.15, 0.42], bend: [-1, -0.5, -0.3] };
          handAsk.R = { kind: 'palm', dir: [0, 0, 1] }; handAsk.L = { kind: 'palm', dir: [0, 0, 1] };
          if (held) {
            life = Math.min(lifeMax, life + lifeMax * 0.014 * dt); hud?.fed(true);
            foe.takes?.({ kind: 'blow', phenomenon: 'briar', amount: 8 * dt * MIGHT, at: tMid(tmp2).clone(), from: me });
            if (Math.random() < dt * 14) petals(tMid(tmp2).clone().add(V(rnd(1), rnd(H * 0.3), rnd(1))), 2, 3, 0.3);
            if (Math.random() < dt * 5) fx.spawn({ kind: 4, x: foe.pos.x + rnd(0.6), y: foe.pos.y + H * 0.5, z: foe.pos.z + rnd(0.6), vx: (me.pos.x - foe.pos.x) * 0.9, vy: 1.5, vz: (me.pos.z - foe.pos.z) * 0.9, life: 1, size: [0.12, 0.08], colour: BLOOD, alpha: 0.95, drag: 0.4 });
          }
          if (act !== a) break;
          if (!held || a.s > 4.4) {
            // (out of them: torn, if it was his doing; or let go)
            const tore = !held;
            for (const cc of a.cs) { const q2 = tipOf(cc); splinters(q2, tore ? 12 : 4, 10); petals(q2, tore ? 14 : 5, 6, 0.5); }
            if (tore) { say('hit', { p: tMid(V()) }); shake = Math.max(shake, 0.45 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 40)); vel.addScaledVector(V(me.pos.x - foe.pos.x, 0, me.pos.z - foe.pos.z).normalize(), 9); }
            dropHeld(); coolOf.grab = 7;
            if (tore) { act = null; for (const cc of canes) free(cc); begin('flinch', { dur: 0.55 }); } else end(0.3);
          }
        }
        else if (a.stage === 'crouch') {
          // (from close by: he sinks, a cane drawn back low behind him. Where it will come up is marked under them, as
          // far as a step of his reaches; the mark goes with them, and is settled `LOCK.grab` before it comes)
          const crouch = 0.64, k = smooth(a.s, 0, 0.28);
          sunk = 0.4 * k; W.chest = [22 * k, 0, 0]; W.head = [-14 * k, 0, 0];
          bodyAt(c.i % 2 ? -0.9 : 0.9, 0.25, -2.2, c.tip); c.rate = 14; c.lenWant = 3.4; c.glowWant = k; c.bow.set(0, -0.3, 0);
          if (a.s < crouch - LOCK.grab || !a.mk) { faceT(10); const far = Math.min(d, GRAB.step + 2.3), dd = d || 1; a.aim ??= V(); a.aim.set(me.pos.x + (tx / dd) * far, 0, me.pos.z + (tz / dd) * far); a.aim.y = ground(a.aim.x, a.aim.z); a.mk ??= mark(a.aim, GRAB.r, crouch + 0.2, 0, 'disc'); moveMark(a.mk, a.aim); }
          else lockMark(a.mk);
          // (and he is in under their guard as it comes)
          if (a.s >= crouch) { const gx = a.aim.x - me.pos.x, gz = a.aim.z - me.pos.z, far = Math.hypot(gx, gz) || 1, go = Math.max(0, far - 2.3) / 0.14; vel.x = (gx / far) * go; vel.z = (gz / far) * go; say('lash', { p: mid(), big: 1 }); to('up'); }
        } else if (a.stage === 'up') {
          // (and it comes up from under them, where it was marked: whoever is within the mark, it has)
          const u = clamp(a.s / 0.16, 0, 1);
          c.tip.set(a.aim.x, a.aim.y + lerp(0.3, 4.6, u), a.aim.z); c.straight = 1; c.rate = 46; c.lenWant = c.root.distanceTo(c.tip) * 1.1 + 0.8; c.glowWant = 1; c.thick = 1.25;
          snap = 30; W.chest = [-16, 0, 0]; W.armR = { at: [-0.3, 1.9, 0.4], bend: [-1, 0, -0.4] };
          if (!a.done.up && a.s > 0.08) {
            a.done.up = true;
            const there = Math.hypot(T.x - a.aim.x, T.z - a.aim.z) < GRAB.r - 0.07 && Math.abs(T.y - a.aim.y) < 2.6;
            if (foe === Pl && there && Pl.hold(me)) { has(); to('hoist'); }
            else strikeAt(a.aim, GRAB.r, 12, 6, 15);
          }
          if (a.stage === 'up' && a.s > 0.5) end(0.2);
        }
        else if (a.stage === 'drag') {
          // (drawn in: it hangs a moment, taut, and then they come all at once, laid along the pull)
          faceT(10);
          const u = clamp(a.s / 0.62, 0, 1), k = u * u * u, hand = bodyAt(0, 1.05, 0.72);
          const at = tmp2.copy(a.p0).lerp(hand, k); at.y = Math.max(at.y, ground(at.x, at.z) + 0.1) + 0.5 * Math.sin(Math.PI * k);
          keep(at); holdCane(); lie(a.p0.x - hand.x, 0.35, a.p0.z - hand.z);
          W.chest = [-12 + 18 * k, 0, 0]; W.armL = { at: [0.18, 1.2, 0.5], bend: [1, -0.5, 0] }; W.armR = { at: [-0.18, 1.2, 0.5], bend: [-1, -0.5, 0] };
          if (!Pl.held) { end(0.2); break; }
          if (u >= 1) to('bite');
        } else if (a.stage === 'bite') {
          keep(bodyAt(0, 0.62, 0.62), 18); holdCane(1); c.lenWant = 2.2;
          fwdOf(yaw, fwd); lie(fwd.x * 0.5, 1, fwd.z * 0.5);
          const k = smooth(a.s, 0.05, 0.3);
          W.chest = [30 * k, 0, 0]; W.head = [26 * k, 0, 0]; W.armL = { at: [0.16, 1.18, 0.48], bend: [1, -0.5, 0] }; W.armR = { at: [-0.16, 1.18, 0.48], bend: [-1, -0.5, 0] }; snap = 18;
          if (!Pl.held) { end(0.2); break; }
          if (!a.done.fed && a.s > 0.34) {
            a.done.fed = true; const p = tMid(V());
            Pl.takes({ kind: 'blow', phenomenon: 'briar', amount: 20 * MIGHT, at: me.pos, dir: fwdOf(yaw, V()), push: 0, lift: 0, from: me });
            life = Math.min(lifeMax, life + lifeMax * FED); fedN++; hud?.fed(true); later(0.5, () => hud?.fed(false));
            petals(p, 30, 7, 0.5); splinters(p, 14, 9); instant(p, 0.12, 1, fwdOf(yaw, V())); shake = Math.max(shake, 0.6); emberWant = 1; say('feed', { p });
            for (const o of canes) o.glow = 1;
          }
          if (a.s > 0.8) to('throw');
        } else if (a.stage === 'throw') {
          if (!a.done.thrown) {
            a.done.thrown = true; fwdOf(yaw, fwd); const out = fwd.clone();
            if (Pl.held) { Pl.takes({ kind: 'blow', phenomenon: 'briar', amount: 5 * MIGHT, at: me.pos, dir: out, push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(out.x * 19, 8.5, out.z * 19); }
            heldP = null; grabLock = false; carry.want.setFromUnitVectors(UP, out.setY(0.4).normalize()); carry.hold = 0.25; free(c); say('swing', { p: mid(), big: 1 });
            vel.addScaledVector(fwd, -4);
          }
          snap = 30; W.chest = [-16, 0, 0]; W.armL = { at: [0.3, 1.45, 0.7], bend: [1, -0.3, 0] }; W.armR = { at: [-0.3, 1.45, 0.7], bend: [-1, -0.3, 0] };
          if (a.s > 0.6) end(0.25);
        } else if (a.stage === 'flail') {
          // (whirled about him on the cane: it hangs before it goes, gathers, is flung wide by its own going; he is
          // drawn the other way and leans back from it, turning with it; and they are beaten on the ground, and whirled
          // back the other way, and beaten on it again, and let go)
          if (!a.done.f0) { a.done.f0 = true; a.th = Math.atan2(w.feet.x - me.pos.x, w.feet.z - me.pos.z); a.R = clamp(Math.hypot(w.feet.x - me.pos.x, w.feet.z - me.pos.z), 4, 13); a.dirn = Math.random() < 0.5 ? 1 : -1; a.ph = Math.random() * TAU; a.om = 1.2; a.turned = 0; a.slams = 0; a.low = w.feet.y - ground(w.feet.x, w.feet.z); say('swing', { p: mid(), big: 1 }); }
          if (!Pl.held) { end(0.2); break; }
          const round = a.slams === 0 ? TAU * 1.1 : TAU * 0.75;
          a.om = Math.min(12.5, a.om + dt * (a.slams ? 16 : 10));
          a.turned += a.om * dt; a.th += a.dirn * a.om * dt; a.R += (5.6 + 0.26 * a.om - a.R) * Math.min(1, dt * 3);
          const down = smooth(a.turned, round - 1.0, round - 0.05), up = smooth(a.om, 1.2, 6.5);
          const hgt = lerp(a.low, 1.3 + 3.4 * Math.sin(Math.min(Math.PI, a.turned * 0.55 + 0.2)) ** 2 + 0.8 * Math.sin(a.turned * 1.7 + a.ph), up) * (1 - down) + 0.2 * down;
          const rx = Math.sin(a.th), rz = Math.cos(a.th), px = me.pos.x + rx * a.R, pz = me.pos.z + rz * a.R;
          keep(tmp2.set(px, Math.max(ground(px, pz), me.pos.y) + hgt, pz), 34); holdCane(1.35);
          c.bow.set(-rz * a.dirn * a.R * 0.02 * a.om, 0.4, rx * a.dirn * a.R * 0.02 * a.om);                              // (the cane lags behind what it carries)
          lie(rx, 0.25 + 0.5 * (1 - up), rz);
          yaw += wrap(a.th - yaw) * Math.min(1, dt * 14); snap = 16;
          W.hips = [0, -0.06, -0.12 * up]; W.chest = [-16 * up, 0, a.dirn * 8]; W.head = [-6, 0, 0]; W.armL = { at: [0.14, 1.3, 0.5], bend: [1, -0.5, 0] }; W.armR = { at: [-0.14, 1.32, 0.52], bend: [-1, -0.5, 0] };
          vel.x -= rx * 1.4 * up * dt * 10; vel.z -= rz * 1.4 * up * dt * 10;
          if (a.turned >= round) {
            const p = w.feet.clone(); p.y = ground(p.x, p.z);
            Pl.burn?.(12 * (Pl.most / 100), me); dust(p, 12, 3); petals(V(p.x, p.y + 0.5, p.z), 22, 7, 0.6); splinters(V(p.x, p.y + 0.3, p.z), 12, 10);
            if (ruin) blastOwn(V(p.x, p.y + 0.8, p.z), 2.6, 0.9);
            shake = Math.max(shake, 0.9); instant(V(p.x, p.y + 0.8, p.z), 0.1, 0.9, V(-rz * a.dirn * 0.5, -1, rx * a.dirn * 0.5).normalize()); say('slam', { p, big: 1 });
            a.slams++; a.turned = 0; a.dirn *= -1; a.om = 3; a.low = 0.2;
            if (a.slams >= 2) {
              const out = V(rx, 0, rz);
              if (Pl.held) { Pl.takes({ kind: 'blow', phenomenon: 'briar', amount: 6 * MIGHT, at: me.pos, dir: out, push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(out.x * 25, 9.5, out.z * 25); }
              heldP = null; grabLock = false; carry.want.setFromUnitVectors(UP, V(rx, 0.35, rz).normalize()); carry.hold = 0.3; free(c);
              vel.addScaledVector(out, -7); to('after');
            }
          }
        } else if (a.stage === 'hoist') {
          // (drawn up into the air: it hangs a moment, and then they go up; and he goes up on his canes after them)
          a.air = true; const g = ground(me.pos.x, me.pos.z);
          if (!a.done.h0) { a.done.h0 = true; a.p0 = w.feet.clone(); a.top = V().copy(me.pos).lerp(a.p0, 0.4); a.top.y = Math.max(g, ground(a.top.x, a.top.z)) + 7.2; say('swing', { p: mid(), big: 1 }); }
          if (!Pl.held) { a.air = false; end(0.2); break; }
          const u = clamp(a.s / 0.52, 0, 1), k = u * u;
          keep(tmp2.copy(a.p0).lerp(a.top, k), 34); holdCane(1.3); lie(a.top.x - a.p0.x, a.top.y - a.p0.y, a.top.z - a.p0.z);
          faceT(10); hoverY = g + 4.6 * k; W.chest = [-18, 0, 0]; W.head = [-24, 0, 0]; W.armR = { at: [-0.3, 1.95, 0.3], bend: [-1, 0, -0.4] };
          if (u >= 1) { a.jn = 0; a.jset = false; to('jug'); }
        } else if (a.stage === 'jug') {
          // (in the air with him: struck from one place to another, each sooner than the last; he goes after them hung
          // from his canes, and is there as they arrive)
          a.air = true;
          if (!Pl.held) { a.air = false; end(0.2); break; }
          if (!a.jset) {
            a.jset = true; a.jfrom = w.feet.clone(); const an = Math.random() * TAU, far = 4.2 + Math.random() * 1.6;
            a.jto = V(a.jfrom.x + Math.sin(an) * far, 0, a.jfrom.z + Math.cos(an) * far); a.jto.y = ground(a.jto.x, a.jto.z) + 6.2 + 1.3 * a.jn + rnd(0.6);
            a.jdur = Math.max(0.2, 0.36 * 0.84 ** a.jn); a.js = 0; a.jsx = a.jn % 2 ? 1 : -1;
          }
          a.js += dt; const u = clamp(a.js / a.jdur, 0, 1), k = 1 - (1 - u) * (1 - u), dx = a.jto.x - a.jfrom.x, dy = a.jto.y - a.jfrom.y, dz = a.jto.z - a.jfrom.z;
          w.feet.copy(a.jfrom).lerp(a.jto, k); w.vel.set(0, 0, 0); w.grounded = false; lie(dx, dy, dz); holdCane(1.1);
          const hl = Math.hypot(dx, dz) || 1, sx2 = a.jto.x - (dx / hl) * 1.7, sz2 = a.jto.z - (dz / hl) * 1.7;
          vel.x = (sx2 - me.pos.x) * 11; vel.z = (sz2 - me.pos.z) * 11; hoverY = a.jto.y - 0.9;
          yaw += wrap(Math.atan2(w.feet.x - me.pos.x, w.feet.z - me.pos.z) - yaw) * Math.min(1, dt * 16);
          const arm = a.jsx < 0 ? 'armR' : 'armL'; snap = u < 0.62 ? 20 : 46;
          if (u < 0.62) { W[arm] = { at: [a.jsx * 0.62, 1.75, -0.1], bend: [a.jsx, 0.1, -0.7] }; W.chest = [-8, a.jsx * 24, 0]; }
          else { W[arm] = { at: [-a.jsx * 0.34, 1.0, 0.66], bend: [a.jsx, -0.5, 0.2] }; W.chest = [18, -a.jsx * 28, 0]; }
          if (u >= 1) {
            const p = tMid(V()); Pl.burn?.(6 * (Pl.most / 100), me); petals(p, 14, 6, 0.4); splinters(p, 8, 9); shake = Math.max(shake, 0.45); say('hit', { p });
            if (a.jn === 1) instant(p, 0.06, 0.6, V(dx, dy, dz).normalize()); body.ghost();
            a.jn++; a.jset = false; if (a.jn >= 3) to('spike');
          }
        } else if (a.stage === 'spike') {
          // (a breath, held over them, three canes bound into one above him; and it comes down, and they are put into the ground)
          a.air = true; const wind = 0.36;
          if (!a.done.m) { a.done.m = true; a.m = takeSome([1, 4, 5, 0, 2, 3].filter((i) => i !== c.i), 3); a.pt = w.feet.clone(); hoverY = a.pt.y + 0.4; say('tell', { p: mid() }); }
          vel.x *= Math.exp(-dt * 8); vel.z *= Math.exp(-dt * 8);
          if (a.s < wind) {
            if (!Pl.held) { a.air = false; end(0.2); break; }
            const k = smooth(a.s, 0, wind * 0.8); keep(a.pt, 30); holdCane(1.1); lie(0, 1, 0.2);
            bound(a.m, bodyAt(0, 3.4 + 1.8 * k, -1.2), { rate: 16, club: k, th: 1 + 0.6 * k, glow: k, bow: V(0, 1.6, 0) });
            snap = 12; W.armL = { at: [0.3, 2.0, -0.1], bend: [1, 0.2, -0.6] }; W.armR = { at: [-0.3, 2.0, -0.1], bend: [-1, 0.2, -0.6] }; W.chest = [-22 * k, 0, 0];
          } else {
            if (!a.done.down) {
              a.done.down = true; fwdOf(yaw, fwd); const p = tMid(V());
              if (Pl.held) { Pl.takes({ kind: 'blow', phenomenon: 'briar', amount: 14 * MIGHT, at: me.pos, dir: V(fwd.x, 0, fwd.z), push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(fwd.x * 8, -36, fwd.z * 8); }
              heldP = null; grabLock = false; carry.want.setFromUnitVectors(UP, V(-fwd.x * 0.3, 1, -fwd.z * 0.3).normalize()); carry.hold = 0.35; free(c);
              petals(p, 26, 8, 0.5); splinters(p, 14, 11); instant(p, 0.14, 1, V(fwd.x * 0.25, -1, fwd.z * 0.25).normalize()); shake = Math.max(shake, 1); say('slam', { p, big: 1.2 }); a.gp = V(p.x + fwd.x * 1.5, ground(p.x, p.z), p.z + fwd.z * 1.5);
            }
            bound(a.m, V(a.gp.x, a.gp.y + 0.4, a.gp.z), { rate: 50, club: 1, th: 1.7, straight: 1 });
            snap = 44; W.armL = { at: [0.2, 0.9, 0.7], bend: [1, -0.5, 0.2] }; W.armR = { at: [-0.2, 0.9, 0.7], bend: [-1, -0.5, 0.2] }; W.chest = [36, 0, 0];
            // (where they come to the ground: dust, and what is built there broken)
            if (!a.done.land && foe === Pl && (w.grounded || a.s > wind + 0.6)) { a.done.land = true; const p = Pl.pos.clone(); dust(p, 12, 3); petals(V(p.x, p.y + 0.4, p.z), 14, 6, 0.6); shake = Math.max(shake, 0.7); if (ruin) blastOwn(V(p.x, p.y + 0.8, p.z), 2.4, 0.8); say('land', { p, big: 1 }); }
            if (a.s > wind + 0.7) { a.air = false; end(0.25); }
          }
        } else if (a.stage === 'after') { snap = 20; W.chest = [-16, 0, 0]; if (a.s > 0.55) end(0.2); }
        if (act === a && a.t > 9) { dropHeld(); a.air = false; end(0.2); }
        break;
      }
      // ---- three canes bound into one, a knot for its head: lifted over him, and brought down on them. They are thrown a long way ----
      case 'maul': {
        const wind = a.quick ? 0.85 : 1.0, lock = LOCK.maul;
        if (once('take', 0)) { a.m = takeSome([0, 1, 4, 5, 2, 3], 3); if (a.m.length < 2) { end(); break; } a.at = V(); a.mk = null; say('tell', { p: me.pos.clone() }); }
        if (a.t < wind) {
          const k = smooth(a.t, 0, wind * 0.8);
          // (where it will land is marked: on them, as far as the club reaches. The mark goes with them, and is settled
          // `LOCK.maul` before it falls: from there he does not turn, and it falls where the mark is)
          if (a.t < wind - lock || !a.mk) { faceT(10); const far = clamp(d, 2.4, MAUL.far), dd = d || 1; a.at.set(me.pos.x + (tx / dd) * far, 0, me.pos.z + (tz / dd) * far); a.at.y = ground(a.at.x, a.at.z); a.mk ??= mark(a.at, MAUL.r, wind + 0.1, 0, 'disc'); moveMark(a.mk, a.at); }
          else lockMark(a.mk);
          bound(a.m, bodyAt(0, 3.0 + 2.8 * k, -1.0 - 1.0 * k), { rate: 13, club: k, th: 1 + 0.6 * k, glow: k, bow: V(0, 2.2, 0) });
          snap = 11; W.armL = { at: [0.28, 1.5 + 0.55 * k, -0.05], bend: [1, 0.2, -0.6] }; W.armR = { at: [-0.28, 1.5 + 0.55 * k, -0.05], bend: [-1, 0.2, -0.6] }; W.chest = [-20 * k, 0, 0]; W.head = [-12 * k, 0, 0];
        } else {
          const s = a.t - wind, hp = a.at;
          bound(a.m, V(hp.x, hp.y + 0.35, hp.z), { rate: 50, club: 1, th: 1.7, straight: 1, bow: V(0, Math.max(0, 3.5 * (1 - s / 0.09)), 0) });
          snap = 44; W.armL = { at: [0.2, 0.85, 0.72], bend: [1, -0.5, 0.2] }; W.armR = { at: [-0.2, 0.85, 0.72], bend: [-1, -0.5, 0.2] }; W.chest = [36, 0, 0]; sunk = 0.25 * (1 - smooth(s, 0.3, 0.7));
          if (once('hit', wind + 0.1)) blow(hp.clone(), MAUL.r - BODY, { hurt: 20, push: 27, lift: 9 });
        }
        if (a.t >= wind + 0.85) end(0.15);
        break;
      }
      // ---- the same club, drawn back to one side, and brought round across them: they are thrown aside, a long way.
      // How far it will reach is marked about him, a ring, a little past where they stand, and goes with them. Settled
      // half a second before it comes: to be out of the ring then, beyond it or close in to him, is to be missed ----
      case 'batter': {
        if (!a.done.rouse) { a.done.rouse = true; rouseVines(); }
        const wind = a.quick ? 0.8 : 0.95, swing = 0.26, set = a.t >= wind - LOCK.batter;
        const ringOf = (R) => [R + BATTER.r + BODY, Math.max(0.4, R * 0.4 - BATTER.r - BODY)];
        if (once('take', 0)) { a.m = takeSome([2, 3, 0, 1, 4, 5], 3); if (a.m.length < 2) { end(); break; } a.sg = Math.random() < 0.5 ? 1 : -1; a.R = clamp(d + 0.9, 2.6, BATTER.far); a.hits = new Set(); const [o2, i2] = ringOf(a.R); a.mk = mark(me.pos, o2, wind + swing * 0.7, i2, 'ring'); say('tell', { p: me.pos.clone() }); }
        if (a.t < wind) {
          const k = smooth(a.t, 0, wind * 0.8);
          if (!set) { faceT(9); a.R = clamp(d + 0.9, 2.6, BATTER.far); const [o2, i2] = ringOf(a.R); sizeMark(a.mk, o2, i2); moveMark(a.mk, me.pos); } else lockMark(a.mk);
          bound(a.m, bodyAt(a.sg * a.R * 0.9, 1.6, -a.R * 0.5), { rate: 13, club: k, th: 1 + 0.6 * k, glow: k, bow: V(0, 0.8, 0) });
          snap = 11; W.chest = [0, a.sg * 34 * k, 0]; W.hipTurn = [0, a.sg * 14 * k, 0]; W[a.sg > 0 ? 'armL' : 'armR'] = { at: [a.sg * 0.7, 1.35, -0.2], bend: [a.sg, 0, -0.6] };
        } else {
          const u = clamp((a.t - wind) / swing, 0, 1), ang = a.sg * lerp(2.1, -2.1, u * u * (3 - 2 * u));
          fwdOf(yaw, fwd); leftOf(yaw, side);
          const tip = V(me.pos.x + (side.x * Math.sin(ang) + fwd.x * Math.cos(ang)) * a.R, me.pos.y + 1.1, me.pos.z + (side.z * Math.sin(ang) + fwd.z * Math.cos(ang)) * a.R);
          tip.y = Math.max(tip.y, ground(tip.x, tip.z) + 0.5);
          const way = V(-(side.x * Math.cos(ang) - fwd.x * Math.sin(ang)) * a.sg, 0, -(side.z * Math.cos(ang) - fwd.z * Math.sin(ang)) * a.sg).normalize();
          bound(a.m, tip, { rate: 55, club: 1, th: 1.7, straight: 1 });
          snap = 44; W.chest = [8, -a.sg * 40 * u + a.sg * 34 * (1 - u), 0]; W.hipTurn = [0, -a.sg * 14 * u, 0];
          if (u > 0.05 && u < 1) {
            // (whoever its outer half meets as it goes round is thrown the way it is going: and no one who is not within the ring that was marked)
            const cm = a.m[0], [o2, i2] = ringOf(a.R), not = new Set(a.hits);
            for (const o of entities.list) { const far = Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z); if (far > o2 - 0.07 + Math.max(0, o.radius - 0.38) || far < i2) not.add(o); }
            for (let q = Math.floor(SEG * 0.4); q < SEG; q += 3) {
              const hit = told('batter', deal({ kind: 'blow', phenomenon: 'briar', at: cm.p[q], to: cm.p[Math.min(SEG, q + 3)], r: BATTER.r, amount: 16, dir: way.clone(), push: 30, lift: 6, from: me, falloff: false, exclude: not }));
              for (const o of hit) { a.hits.add(o); not.add(o); const p = o.pos.clone().setY(o.pos.y + 1); petals(p, 18, 7, 0.4); splinters(p, 12, 11); shake = Math.max(shake, 0.9); instant(p, 0.1, 0.9, way.clone()); say('slam', { p, big: 1 }); }
            }
            if (ruin && ruin.touches(tip, 1.2)) blastOwn(tip.clone(), 2.4, 0.9);
          }
          if (once('hiss', wind)) say('sweep', { p: me.pos.clone() });
        }
        if (a.t >= wind + swing + 0.6) end(0.15);
        break;
      }
      // ---- over the ground on his canes, to them: and then his hand, or his club, or a cane up from under them ----
      case 'rush': {
        if (a.stage === 'start') { a.to = spot(Math.random() < 0.5 ? 'behind' : 'near'); mark(a.to, 2.2, 0.75); say('tell', { p: me.pos.clone() }); to('coil'); }
        // (he gathers himself, his canes alight, half a second, where he will come to marked on the ground: then he is gone)
        if (a.stage === 'coil') {
          faceT(8); snap = 12; W.chest = [30, 0, 0]; W.head = [-20, 0, 0]; sunk = 0.3; for (const o of canes) if (!o.job && o.i < Math.min(canesN, ARMS)) o.glowWant = smooth(a.s, 0, 0.36);
          if (a.s >= 0.45) { say('leap', { p: me.pos.clone() }); to('go'); }
          break;
        }
        const dx = a.to.x - me.pos.x, dz = a.to.z - me.pos.z, far = Math.hypot(dx, dz);
        if (far > 1.6 && a.s < 1.3) { vel.x = (dx / far) * 28; vel.z = (dz / far) * 28; yaw += wrap(Math.atan2(dx, dz) - yaw) * Math.min(1, dt * 12); W.chest = [26, 0, 0]; W.head = [-22, 0, 0]; if (Math.random() < dt * 14) body.ghost(); }
        else { vel.x *= 0.3; vel.z *= 0.3; const mine2 = foe === you && !you.held && !you.felled, r = Math.random(); begin(r < 0.36 ? 'claws' : r < 0.6 ? 'maul' : r < 0.8 || !mine2 ? 'batter' : 'skyward', { stage: 'start', quick: true }); }
        break;
      }
      // ---- the great blow: he goes up on his canes, binds six of them into one, and holds it over him; and it falls along the ground before him ----
      case 'greatmaul': {
        a.air = true; const g = ground(me.pos.x, me.pos.z);
        if (a.stage === 'raise') {
          if (!a.done.take) { a.done.take = true; a.m = takeSome([0, 1, 2, 3, 4, 5], 6); a.next = 0.5; say('charge', { p: me.pos.clone() }); }
          const charge = clamp(a.s / GREAT.hold, 0, 1), k = smooth(a.s, 0, 0.8);
          hoverY = g + 4.0 * k; darkWant = 0.3 + 0.45 * charge; snap = 7;
          // (where it will fall is marked along the ground before him from the first, round after round: they turn with
          // him as he holds it up, and are settled `GREAT.set` before it falls)
          a.mks ??= Array.from({ length: Math.floor((GREAT.long - 2.6) / 3.1) + 1 }, () => mark(me.pos, GREAT.wide, GREAT.hold + 0.12, 0, 'disc'));
          if (a.s < GREAT.hold - GREAT.set) { faceT(4); fwdOf(yaw, fwd); a.mks.forEach((h, q) => moveMark(h, tmp3.set(me.pos.x + fwd.x * (2.6 + 3.1 * q), 0, me.pos.z + fwd.z * (2.6 + 3.1 * q)))); }
          else if (!a.done.set) { a.done.set = true; say('pin', { p: T.clone() }); for (const h of a.mks) lockMark(h); }
          bound(a.m, bodyAt(0, 6.5 + 4.5 * k, -1.5 - 2.5 * k), { rate: 9, club: k, th: 1.2 + 1.3 * charge, glow: 0.3 + 0.7 * charge, bow: V(0, 3, 0), len: 9 + 5 * k });
          W.armL = { at: [0.3, 2.0, -0.08], bend: [1, 0.2, -0.6] }; W.armR = { at: [-0.3, 2.0, -0.08], bend: [-1, 0.2, -0.6] }; W.chest = [-22 * k, 0, 0]; W.head = [-14, 0, 0];
          // (the instant held, again and again, each sooner than the last: and not at the very end)
          if (a.s >= a.next && a.s < GREAT.hold - 0.12) { instant(a.m[0] ? tipOf(a.m[0]) : mid(V()), lerp(0.04, 0.085, charge), 0.4 + 0.5 * charge); a.next = a.s + lerp(0.62, 0.09, charge * charge); shake = Math.max(shake, 0.1 + 0.25 * charge); }
          if (Math.random() < dt * (6 + 30 * charge) && a.m[0]) petals(tipOf(a.m[0]), 1, 3, 0.6);
          if (a.s >= GREAT.hold) to('fall');
        } else if (a.stage === 'fall') {
          fwdOf(yaw, fwd); const fw = V(fwd.x, 0, fwd.z), end2 = V(me.pos.x + fw.x * GREAT.long, 0, me.pos.z + fw.z * GREAT.long); end2.y = ground(end2.x, end2.z) + 0.4;
          bound(a.m, end2, { rate: 60, club: 1, th: 2.6, straight: 1, len: GREAT.long + 3, bow: V(0, Math.max(0, 5 * (1 - a.s / 0.1)), 0) });
          snap = 44; W.armL = { at: [0.2, 0.8, 0.75], bend: [1, -0.5, 0.2] }; W.armR = { at: [-0.2, 0.8, 0.75], bend: [-1, -0.5, 0.2] }; W.chest = [40, 0, 0]; hoverY = g + 2.2;
          if (!a.done.hit && a.s > 0.12) {
            a.done.hit = true; darkWant = 0;
            const from = V(me.pos.x + fw.x * 2, g + 1, me.pos.z + fw.z * 2);
            told('greatmaul', deal({ kind: 'blow', phenomenon: 'briar', at: from, to: V(end2.x, end2.y + 0.6, end2.z), r: GREAT.wide - BODY - 0.45, amount: 38, dir: fw.clone(), push: 34, lift: 12, from: me, falloff: false }));
            for (let q = 2; q <= GREAT.long; q += 2.2) { const p = V(me.pos.x + fw.x * q, 0, me.pos.z + fw.z * q); p.y = ground(p.x, p.z); dust(p, 5, 2.4); petals(V(p.x, p.y + 0.8, p.z), 10, 7, 1); splinters(V(p.x, p.y + 0.4, p.z), 6, 11); if (ruin) blastOwn(V(p.x, p.y + 0.8, p.z), 2.6, 1); }
            const midp = V(me.pos.x + fw.x * 8, g + 1.5, me.pos.z + fw.z * 8);
            instant(midp, 0.18, 1, fw.clone()); white = Math.max(white, 0.3); shake = Math.max(shake, 1.2); say('bang', { p: midp });
          }
          if (a.s > 0.95) { a.air = false; to('rise'); }
        } else { W.chest = [20, 0, 0]; if (a.s > 0.5) end(0.3); }
        break;
      }
      // ---- his garden: he lifts his joined hands, and says its name; and it is raised about them ----
      case 'garden': {
        faceT(6); guard = 0.3;
        const k = smooth(a.t, 0, 0.6), dn = smooth(a.t, 2.3, 3.0);
        sunk = 0.3 * k * (1 - dn); snap = 6;
        W.armL = { at: [0.035, lerp(1.1, 1.62, k * (1 - dn)), 0.3], bend: [1, -0.5, 0.1] }; W.armR = { at: [-0.035, lerp(1.1, 1.62, k * (1 - dn)), 0.29], bend: [-1, -0.5, 0.1] }; W.head = [lerp(13, -18, k * (1 - dn)), 0, 0]; W.chest = [-6 * k, 0, 0];
        for (const o of canes) if (!o.job && o.i < canesN) { o.glowWant = k * (1 - dn); o.bow.set(0, 1.6, 0); }
        if (once('word', 0.25)) { hud?.words(['Hortus conclusus.'], 0, ['boom']); say('pin', { p: mid() }); }
        if (once('said', 0.5)) { hud?.words(['Hortus conclusus.'], 1, ['boom']); domStart(); instant(mid(V()), 0.1, 0.8); }
        if (once('quiet', 2.4)) hud?.quiet();
        if (a.t >= a.dur) end(0.2);
        break;
      }
      // ---- brought to half: the briar comes out of him as it will: ten canes, and from here nothing more of the ground ----
      case 'ascend': {
        guard = 0.3; darkWant = 0.35 * (1 - smooth(a.t, 2.2, 3.0));
        // (what bursts out of him when the briar comes reaches so far: marked about him from the first)
        if (once('ring', 0)) lockMark(mark(me.pos, 5 + BODY, 1.2, 0, 'disc'));
        const k = smooth(a.t, 0, 0.5), up = smooth(a.t, 1.2, 1.5);
        sunk = 0.5 * k * (1 - up); W.chest = [lerp(46 * k, -18, up), 0, 0]; W.head = [lerp(30 * k, -26, up), 0, 0]; snap = up > 0 ? 26 : 8;
        W.armL = { at: [lerp(0.1, 0.75, up), lerp(1.0, 1.3, up), lerp(0.3, 0.05, up)], bend: [1, -0.4, -0.3] }; W.armR = { at: [lerp(-0.1, -0.75, up), lerp(1.0, 1.3, up), lerp(0.3, 0.05, up)], bend: [-1, -0.4, -0.3] };
        if (up <= 0) { for (const c of canes) if (c.i < 4) { take(c); bodyAt(rnd(1.2), 0.9 + rnd(0.5), -0.6 + rnd(0.6), c.tip); c.rate = 6; c.lenWant = 1.8; c.glowWant = k; } if (Math.random() < dt * 20) petals(mid(V()), 1, 2, 0.4); }
        if (once('burst', 1.2)) {
          phase2 = true; lifeMax = LIFE * SECOND; life = lifeMax; canesN = NC; thickWant = 1.3; hud?.two(true); hud?.name(HP_NAME2); if (foe === you) you.most = 300;
          for (const c of canes) free(c);
          const p = mid(V()); petals(p, 60, 9, 0.8); splinters(p, 30, 12); instant(p, 0.16, 1); white = Math.max(white, 0.3); shake = Math.max(shake, 1);
          dust(me.pos, 14, 4); for (const m of marks) { m.on = false; m.m.visible = false; }
          told('ascend', deal({ kind: 'blow', phenomenon: 'thicket', at: p, r: 5, amount: 8, push: 16, lift: 6, from: me }));
          for (const c of canes) { c.glow = 1; c.fresh = c.i >= 4; }
          say('bloom', { p });
        }
        if (a.t >= a.dur) end(0.3);
        break;
      }
      // ---- the Thicket: he kneels, every cane in the ground; the ground about them is marked, ring within ring; and it comes up ----
      case 'thicket': {
        if (a.stage === 'root') {
          const k = smooth(a.s, 0, 0.5), charge = clamp(a.s / THICK.hold, 0, 1);
          faceT(3); sunk = 0.55 * k; darkWant = 0.3 + 0.45 * charge; snap = 7;
          W.chest = [34 * k, 0, 0]; W.head = [20 * k, 0, 0]; W.armL = { at: [0.34, 0.5, 0.42], bend: [1, -0.3, -0.2] }; W.armR = { at: [-0.34, 0.5, 0.42], bend: [-1, -0.3, -0.2] };
          handAsk.R = { kind: 'palm', dir: [0, -1, 0] }; handAsk.L = { kind: 'palm', dir: [0, -1, 0] };
          for (const c of canes) if (c.i < canesN) { take(c); const an = yaw + (c.i / canesN) * TAU; c.tip.set(me.pos.x + Math.sin(an) * 2.2, me.pos.y - 1.6, me.pos.z + Math.cos(an) * 2.2); c.under = a.s > 0.3; c.rate = 14; c.lenWant = 4.2; c.glowWant = 0.3 + 0.7 * charge; c.bow.set(0, 1.4, 0); }
          if (once('tell', 0)) { say('charge', { p: me.pos.clone() }); a.C = T.clone(); a.next = 0.5; }
          if (a.s < THICK.hold - THICK.set) a.C.copy(T).setY(ground(T.x, T.z));
          else if (!a.done.set) { a.done.set = true; const left = THICK.hold - a.s; a.from = Array.from({ length: 6 }, (_, i) => { const an = (i / 6) * TAU + Math.random() * 0.5, rr = 10 + 3 * Math.random(); return V(a.C.x + Math.sin(an) * rr, a.C.y, a.C.z + Math.cos(an) * rr); }); a.from.forEach((q, i) => mark(q, 2.1, left + i * 0.16)); say('pin', { p: a.C.clone() }); }
          // (the instant held, again and again, each sooner than the last: and not at the very end)
          if (a.s >= a.next && a.s < THICK.hold - 0.12) { instant(mid(V()), lerp(0.04, 0.085, charge), 0.4 + 0.5 * charge); a.next = a.s + lerp(0.62, 0.09, charge * charge); shake = Math.max(shake, 0.1 + 0.25 * charge); }
          if (Math.random() < dt * (6 + 30 * charge)) { const an = Math.random() * TAU, r = 1 + Math.random() * 3; petals(V(me.pos.x + Math.sin(an) * r, me.pos.y + 0.2, me.pos.z + Math.cos(an) * r), 1, 2.5, 0.1); }
          if (a.s >= THICK.hold) { for (const c of canes) { c.thick = 1.3; } to('bloom'); }
        } else if (a.stage === 'bloom') {
          sunk = 0.55; W.chest = [40, 0, 0]; W.head = [-10, 0, 0];
          for (const c of canes) if (c.job?.kind === 'held') { c.under = true; c.glowWant = 1; }
          // (six great briars, from all round where they stood, one after another: each comes after them)
          (a.from ?? []).forEach((q, i) => { if (once('v' + i, i * 0.16)) vineUp(q, { tell: 0, told: true, hurt: 17, speed: VINE.speed * 1.08 }); });
          if (once('heart', THICK.rings.length * 0.2 + 0.15)) { instant(V().copy(a.C).setY(a.C.y + 2), 0.16, 1); shake = Math.max(shake, 1); say('bloom', { p: a.C.clone() }); for (let i = 0; i < 10; i++) petals(V(a.C.x + rnd(8), a.C.y + 2 + Math.random() * 4, a.C.z + rnd(8)), 6, 5, 1.5); }
          if (a.s > THICK.rings.length * 0.2 + 0.5) { darkWant = 0; to('rise'); }
        } else { const k = 1 - smooth(a.s, 0.2, 0.9); sunk = 0.55 * k; W.chest = [34 * k, 0, 0]; if (a.s > 0.4) for (const c of canes) free(c); if (a.s > 1.0) end(0.3); }
        break;
      }
      default: end();
    }
    if (act === a && a.t > 12) { dropHeld(); end(0.2); }
  }

  // ===================================================================================== how he stands
  function stance(dt) {
    const br = Math.sin(t * 1.3), sp = Math.hypot(vel.x, vel.z), going = grounded && sp > 0.5 ? clamp(sp / (phase2 ? RUN : WALK), 0, 1.4) : 0, s = Math.sin(gait * TAU);
    snap = 9; handAsk.R = handAsk.L = null; sunk = 0;
    if (!phase2) {
      // (his hands joined before him, his head down: he does not lift them)
      W.hips = [0.008 * s * going, -0.02 * going, 0]; W.hipTurn = [0, 3 * s * going, 0]; W.spine = [3, 0, 0]; W.chest = [7 + 0.8 * br, -3 * s * going, 0]; W.neck = [6, 0, 0]; W.head = [13, 0, 0];
      W.armR = { at: [-0.035, 1.1 + 0.005 * br, 0.235], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.035, 1.1 + 0.005 * br, 0.245], bend: [1, -0.6, 0.1] };
      feetAt = [[0.1, 0.02], [-0.1, -0.03]];
    } else {
      // (bent, his hands open and hanging, his face up out of it at them)
      W.hips = [0.015 * s * going, -0.1 - 0.05 * going, 0]; W.hipTurn = [0, 6 * s * going, 0]; W.spine = [10, 0, 0]; W.chest = [20 + 2 * br, -8 * s * going, 0]; W.neck = [-8, 0, 0]; W.head = [-16, 4 * Math.sin(t * 0.7), 0];
      W.armR = { at: [-0.36, 0.78 + 0.02 * br, 0.26 + 0.2 * s * going], bend: [-1, -0.2, -0.4] }; W.armL = { at: [0.36, 0.8 + 0.02 * br, 0.26 - 0.2 * s * going], bend: [1, -0.2, -0.4] };
      feetAt = [[0.17, 0.08], [-0.17, -0.1]];
    }
    // (hung from his canes: his legs under him, his arms loose)
    if (floating && !act) { W.chest = [12, 0, 0]; W.hips = [0, 0, 0]; }
    void dt;
  }
  function feetFrame(dt) {
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const sp = Math.hypot(vel.x, vel.z), along = sp > 0.05 ? tmp.set(vel.x / sp, 0, vel.z / sp) : fwd;
    if (grounded && sp > 0.5) gait += dt * clamp(sp / 2.4, 0.75, 3.2);
    for (const f of feet) {
      const base = tmp2.copy(me.pos).addScaledVector(side, f.k * 0.11 * S);
      if (!grounded) f.want.copy(base).addScaledVector(fwd, f.k > 0 ? 0.1 : -0.18).setY(me.pos.y + 0.16 * S + (f.k > 0 ? 0.16 : 0));
      else if (sp > 0.5) {
        const ph = (gait + (f.k > 0 ? 0 : 0.5)) % 1, stride = clamp(sp * 0.19, 0.16, 0.7) * S;
        base.addScaledVector(along, -Math.cos(ph * TAU) * stride);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S + Math.max(0, Math.sin(ph * TAU)) * (phase2 ? 0.22 : 0.1) * S);
      } else {
        const fa = feetAt[f.k > 0 ? 0 : 1]; base.copy(me.pos).addScaledVector(side, fa[0] * S).addScaledVector(fwd, fa[1] * S);
        const g0 = ground(base.x, base.z); f.want.copy(base).setY((me.pos.y < g0 - 0.05 ? me.pos.y : g0) + ANKLE * S);
      }
      f.at.lerp(f.want, Math.min(1, dt * 24));
    }
  }
  /** What he does with himself, sprung toward, and laid on him; his hands. */
  let sunkP = 0;
  // What is alive in him whatever he does, laid over it: he breathes, and sways a little; he leans into the way he
  // sets off and against what stops him (hung from his canes he swings under them instead, late); and his head keeps
  // to them, a moment behind.
  const velWas = V(), bent = { x: 0, z: 0, head: 0 };
  function alive(dt) {
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    const ax = (vel.x - velWas.x) / Math.max(dt, 1e-3), az = (vel.z - velWas.z) / Math.max(dt, 1e-3); velWas.copy(vel);
    const af = clamp((ax * dFwd.x + az * dFwd.z) / 70, -1, 1), al = clamp((ax * dSide.x + az * dSide.z) / 70, -1, 1), vf = clamp((vel.x * dFwd.x + vel.z * dFwd.z) / 16, -1, 1), vl = clamp((vel.x * dSide.x + vel.z * dSide.z) / 16, -1, 1);
    const wx = (floating ? -11 : 6) * af + (floating ? 9 : 6) * vf, wz = (floating ? 13 : 5) * al + (floating ? 8 : 4) * vl;
    bent.x += (wx - bent.x) * Math.min(1, dt * 4.5); bent.z += (wz - bent.z) * Math.min(1, dt * 4.5);
    const br = Math.sin(t * 1.3), slow = Math.sin(t * 0.47 + 1.3), T2 = tPos();
    const turn = phase === 'fight' ? clamp(wrap(Math.atan2(T2.x - me.pos.x, T2.z - me.pos.z) - yaw) * 57.3, -55, 55) : 0;
    bent.head += (turn - bent.head) * Math.min(1, dt * 3.5);
    const add = (key, x, y, z) => { const w = W[key] ?? [0, 0, 0]; W[key] = [w[0] + x, (w[1] ?? 0) + y, (w[2] ?? 0) + z]; };
    add('spine', 0.5 * bent.x, 0, -0.5 * bent.z); add('chest', bent.x + 1.1 * br, 2 * slow, -bent.z);
    add('neck', 0, 0.3 * bent.head, 0); add('head', -0.3 * bent.x, 0.55 * bent.head, 2.5 * slow);
  }
  function dress(dt, at = me.pos) {
    if (phase === 'fight') alive(dt);
    const k = snap, damp = 2 * k * 0.8, n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    const spring = (c, v, w) => { for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { v[i] += (k * k * (w[i] - c[i]) - damp * v[i]) * h; c[i] += v[i] * h; } };
    sunkP += (sunk - sunkP) * Math.min(1, dt * 10); W.hips = [W.hips[0], W.hips[1] - sunkP, W.hips[2]];
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) spring(P[key], PV[key], W[key]);
    for (const arm of ['armL', 'armR']) { spring(P[arm].at, PV[arm].at, W[arm].at); spring(P[arm].bend, PV[arm].bend, W[arm].bend ?? [0, -0.3, -1]); }
    emberK += (emberWant - emberK) * Math.min(1, dt * 3); body.ember = emberK; body.own.uGone.value = gone;
    body.root.visible = true;
    body.pose({
      dt, at, yaw, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend }, armR: { at: P.armR.at, bend: P.armR.bend },
      legL: { at: feet[0].at, bend: [0.2, 0, 1] }, legR: { at: feet[1].at, bend: [-0.2, 0, 1] },
    });
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    for (const S2 of ['R', 'L']) {
      const hh = handAsk[S2], out = S2 === 'R' ? palmR : palmL;
      if (hh) body.hand(S2, hh.kind, dDir.set(0, 0, 0).addScaledVector(dSide, hh.dir[0]).addScaledVector(UP, hh.dir[1]).addScaledVector(dFwd, hh.dir[2]), out); else body.palmAt(S2, out);
    }
    body.ghostsFrame(dt);
    canesFrame(dt);
  }

  // ===================================================================================== moving
  let breachT = 0;
  function physics(dt) {
    const g = ground(me.pos.x, me.pos.z);
    if (hover > 0) { vel.y += ((hoverY - me.pos.y) * 30 - vel.y * 10) * dt; vel.x *= Math.exp(-dt * 3.5); vel.z *= Math.exp(-dt * 3.5); }
    else if (!grounded) vel.y -= GRAV * dt;
    me.pos.addScaledVector(vel, dt);
    if (me.pos.y <= g) {
      if (!grounded && vel.y < -8) { const p = me.pos.clone().setY(g); say('land', { p, big: Math.min(1, -vel.y / 26) }); shake = Math.max(shake, 0.3); dust(p, 6, 1.6); }
      me.pos.y = g; if (vel.y < 0) vel.y = 0; grounded = true;
    } else if (grounded && me.pos.y > g + 0.35) grounded = false;
    else if (grounded) me.pos.y = g;
    if (grounded) { const f = Math.exp(-dt * 9); vel.x *= f; vel.z *= f; } else { const f = Math.exp(-dt * 0.25); vel.x *= f; vel.z *= f; }
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 6;
    if (hd > edge) { me.pos.x = world.home[0] + (hx / hd) * edge; me.pos.z = world.home[1] + (hz / hd) * edge; vel.x *= -0.3; vel.z *= -0.3; }
    // (what is built in his way: the briar goes through it)
    breachT -= dt;
    if (ruin && breachT <= 0 && Math.hypot(vel.x, vel.z) > 1 && ruin.touches(tmp.copy(me.pos).setY(me.pos.y + 1.1).addScaledVector(fwdOf(Math.atan2(vel.x, vel.z), fwd), 0.7), 0.6)) { breachT = 0.3; const p = tmp.clone(); blastOwn(p, 1.8, 0.8); splinters(p, 8, 7); }
  }
  // ---- hung from his canes, with the briar out as it will. Four of them are legs to him: he goes over the ground on
  // them, a man's height up and more, and throws his canes from there; he comes down for what his hand and his club
  // do; and what he does in the air puts him where it wants him (`act.air`: it sets how high). ----
  function floatFrame(dt) {
    const g = ground(me.pos.x, me.pos.z), k = act?.kind;
    if (act?.air) { floating = true; hover = 1; grounded = false; floatH = Math.max(0.4, me.pos.y - g); return; }
    const want = !phase2 ? 0 : act ? (FLOAT2[k] ?? 0) : aloft || (flatTo(foe) > 6.5 && !still) ? HANG : 0;
    if (want === 0) floatH = Math.min(floatH, Math.max(0, me.pos.y - g));
    floatH += (want - floatH) * Math.min(1, dt * (want < floatH ? 7 : 3));
    if (want === 0 && floatH < 0.12) { if (floating) { floating = false; hover = 0; } floatH = 0; return; }
    floating = true; hover = 1; grounded = false; hoverY = g + floatH + 0.16 * Math.sin(t * 1.7) + 0.07 * Math.sin(t * 3.1 + 1);
  }
  function walkToward(T, speed, dt) {
    const to = tmp3.set(T.x - me.pos.x, 0, T.z - me.pos.z); if (to.lengthSq() < 1e-4) return; to.normalize().multiplyScalar(speed);
    if (grounded || floating) { vel.x += (to.x - vel.x) * Math.min(1, dt * (floating ? 9 : 18)); vel.z += (to.z - vel.z) * Math.min(1, dt * (floating ? 9 : 18)); }
  }

  // ===================================================================================== the button
  function placeFor(feet0, way) {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.14]) for (const d of [AHEAD, AHEAD - 3, AHEAD + 4]) {
      const ang = way + turn, x = feet0.x + Math.sin(ang) * d, z = feet0.z + Math.cos(ang) * d, g = world.ground(x, z);
      if (g < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 6) continue;
      if (ruin && (ruin.touches(V(x, g + 1, z), 1.6) || ruin.touches(V(x, g + 2.6, z), 1.6))) continue;
      if (world.colliders.some((c) => !c.tree?.down && Math.hypot(c.x - x, c.z - z) < c.r + 1.4)) continue;
      return V(x, g, z);
    }
    const x = feet0.x + Math.sin(way) * AHEAD, z = feet0.z + Math.cos(way) * AHEAD;
    return V(x, ground(x, z), z);
  }
  function start(feet0, way) {
    phase = 'ritual'; held = 0; step = 0; t = 0;
    caster.copy(feet0); spawn.copy(placeFor(feet0, way));
    hud?.words(WORDS, 0, ['', '', 'name']);
    say('begin');
  }
  function fizzle() { phase = 'idle'; hud?.quiet(); say('fizzle'); cool = 0.4; }
  function commit() { phase = 'summon'; t = 0; for (const k in cine) delete cine[k]; say('commit', { p: caster.clone() }); }
  /** He is there, at the place, facing whoever called him. */
  function manifest(at = spawn) {
    me.pos.copy(at); yaw = Math.atan2(caster.x - at.x, caster.z - at.z); vel.set(0, 0, 0); grounded = true; act = null; sunk = sunkP = 0; floatH = 0; floating = false; hover = 0; thickSeen = false;
    life = LIFE; lifeMax = LIFE; phase2 = false; rage = 0; dom.seen = 0; fedN = 0; gone = 0; hitK = 0; guard = 0; dark = darkWant = 0; emberK = emberWant = 0.12;
    canesN = 4; thick = thickWant = 1; ambT = 2; grabLock = false; held3.left = 0;
    hud?.two(false); hud?.name(HP_NAME);
    for (const k in coolOf) delete coolOf[k];
    body.own.uGone.value = 0; body.own.uFuse.value = 0; me.solid = true; foe = you;
    canesClear();
    settleFeet(); stance(0);
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) P[key] = [...W[key]];
    P.armL = { at: [...W.armL.at], bend: [...W.armL.bend] }; P.armR = { at: [...W.armR.at], bend: [...W.armR.bend] }; PV = zero();
    body.settle();
  }
  /** His coming, beat by beat (after the last word). */
  function summonFrame(dt) {
    t += dt;
    lockK = true; viewWant = 1;
    const toC = tmp.set(caster.x - spawn.x, 0, caster.z - spawn.z).normalize().clone(), sideC = V(-toC.z, 0, toC.x);
    const eyeAt = (base, back, across, up) => { view.eye.copy(base).addScaledVector(toC, back).addScaledVector(sideC, across); view.eye.y = Math.max(base.y, ground(view.eye.x, view.eye.z)) + up; };
    // (briar up through the ground, in a line from them to the place)
    if (t < BEAT.creep) {
      const u = ease(t / BEAT.creep), p = tmp2.copy(caster).lerp(spawn, u).addScaledVector(sideC, 0.5 * Math.sin(u * 11)); p.y = ground(p.x, p.z);
      cine.crept = (cine.crept ?? 0) + dt;
      if (cine.crept > 0.035) { cine.crept = 0; spikes.add(V(p.x + rnd(0.25), p.y - 0.1, p.z + rnd(0.25)), V(rnd(0.5), 0, rnd(0.5)), 0.35 + 0.5 * Math.random(), 2.6, 0.12); if (Math.random() < 0.5) petals(V(p.x, p.y + 0.3, p.z), 1, 1.5, 0.1); if (Math.random() < 0.25) say('dig', { p: p.clone() }); }
      eyeAt(caster, 3.4, 1.4, 2.6); view.target.copy(caster).lerp(spawn, 0.7).setY(spawn.y + 0.5);
      return;
    }
    if (!cine.broke) {
      cine.broke = true; manifest(spawn); me.alive = false;
      erupt(spawn, 2.6, { n: 16, h: 2.6, stay: 2.4, power: 0.8 }); shake = Math.max(shake, 0.6); say('erupt', { p: spawn.clone(), big: 1.3 });
    }
    // him: lifted out of the ground, his hands joined, his head down; his canes unfold, one after another, and each is
    // cracked across the ground; he lifts his head; the word; all four come down round whoever called him
    stance(dt); snap = 5;
    const up = ease((t - BEAT.rise) / (BEAT.risen - BEAT.rise)), g = ground(spawn.x, spawn.z);
    me.pos.set(spawn.x, g - 2.05 * (1 - up), spawn.z); grounded = true; vel.set(0, 0, 0);
    if (t < BEAT.risen && Math.random() < dt * 16) { dust(spawn, 1, 1.2); petals(V(spawn.x + rnd(0.6), g + 0.3, spawn.z + rnd(0.6)), 1, 2, 0.1); }
    for (const c of canes) c.furled = !(c.i < 4 && t >= BEAT.canes + c.i * 0.36);
    for (let i = 0; i < 4; i++) if (t >= BEAT.canes + i * 0.36 + 0.5 && !cine['crack' + i]) {
      cine['crack' + i] = true; const an = Math.atan2(toC.x, toC.z) + [0.9, -0.9, 0.4, -0.4][i], to = V(spawn.x + Math.sin(an) * 6.5, 0, spawn.z + Math.cos(an) * 6.5); to.y = ground(to.x, to.z) + 0.3;
      whip(canes[i], to, { tell: 0.2, harmless: true, onLand: (p) => erupt(p, 1.2, { n: 4, h: 1.1, quiet: true, power: 0.3 }) });
    }
    emberWant = t > BEAT.word - 0.5 ? 1 : 0.12;
    if (t > BEAT.word - 0.6) { const k = smooth(t, BEAT.word - 0.6, BEAT.word); W.head = [lerp(13, -8, k), 0, 0]; W.chest = [lerp(7, 0, k), 0, 0]; }
    if (t >= BEAT.word - 0.3 && !cine.word) { cine.word = true; hud?.words(['Forgive me.'], 0, ['boom']); say('pin', { p: mid() }); }
    if (t >= BEAT.word && t < BEAT.slam) hud?.words(['Forgive me.'], 1, ['boom']);
    if (t >= BEAT.slam - 0.34 && !cine.slam) {
      cine.slam = true; hud?.quiet();
      for (let i = 0; i < 4; i++) { const an = (i / 4) * TAU + 0.6, to = V(caster.x + Math.sin(an) * 2.6, 0, caster.z + Math.cos(an) * 2.6); to.y = ground(to.x, to.z) + 0.2; whip(canes[i], to, { tell: 0.34, harmless: true, quiet: i > 0, onLand: (p) => erupt(p, 1.5, { n: 6, h: 1.6, quiet: i > 0, power: 0.4 }) }); }
      later(0.46, () => { white = Math.max(white, 0.3); shake = Math.max(shake, 0.9); instant(V(caster.x, caster.y + 1, caster.z), 0.12, 0.9); say('bang', { p: caster.clone() }); });
    }
    if (t >= BEAT.pose) { hud?.show(true); hud?.life(1); }
    feetFrame(dt);
    dress(dt);
    // the eye: low before the place as the ground breaks and he is lifted; round to his side as his canes unfold; on
    // his face for the word; behind whoever called him as they come down; back on him as he stands
    if (t < BEAT.risen) { const k = ease((t - BEAT.creep) / (BEAT.risen - BEAT.creep)); eyeAt(spawn, lerp(6.6, 4.6, k), lerp(1.6, 1.0, k), lerp(0.7, 1.2, k)); view.target.copy(spawn).setY(g + lerp(0.5, 1.4, k)); cineFov += (-8 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.word - 0.7) { const k = ease((t - BEAT.risen) / (BEAT.word - 0.7 - BEAT.risen)); eyeAt(spawn, lerp(5.4, 6.4, k), lerp(-2.6, -4.2, k), lerp(1.6, 2.4, k)); view.target.copy(spawn).setY(g + 2.0); cineFov += (6 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.slam - 0.3) { eyeAt(spawn, 2.3, 0.45, 1.72); view.target.copy(spawn).setY(g + 1.74); cineFov += (-18 - cineFov) * Math.min(1, dt * 4); }
    else if (t < BEAT.slam + 0.8) { eyeAt(caster, 6.0, 3.2, 2.8); view.target.copy(caster).lerp(spawn, 0.3).setY(caster.y + 1.4); cineFov += (4 - cineFov) * Math.min(1, dt * 6); }
    else { const k = smooth(t, BEAT.slam + 0.8, BEAT.free); eyeAt(spawn, lerp(4.6, 5.2, k), 0.4, TALL * 0.6); view.target.copy(spawn).setY(g + TALL * 0.66); cineFov += (-14 - cineFov) * Math.min(1, dt * 3); }
    if (t >= BEAT.free) {
      phase = 'fight'; lockK = false; viewWant = 0; cineFov = 0; me.alive = true; entities.add(me); idleFor = 0.6; emberWant = 0.12;
      for (const c of canes) c.furled = false;
      hud?.show(true); hud?.life(1);
      say('fight', { p: me.pos.clone() });
    }
  }
  /** Brought down: he kneels; the briar falls from him and is petals; and he goes to ash. */
  function fall() {
    if (phase !== 'fight') return;
    dropHeld(); phase = 'fall'; t = 0; act = null; floatH = 0; floating = false; hover = 0; viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); life = 0;
    for (const c of canes) c.job = null;
    for (const k of marks) { k.on = false; k.m.visible = false; }
    hud?.life(0); say('fall', { p: me.pos.clone() });
  }
  function fallFrame(dt) {
    t += dt;
    stance(dt);
    const k = smooth(t, 0, 1.0);
    sunk = 0.62 * k; W.chest = [lerp(10, 26, k), 0, 0]; W.head = [lerp(13, -24, smooth(t, 1.2, 2.2)), 0, 0]; W.spine = [8 * k, 0, 0]; snap = 5;
    W.armR = { at: [-0.035, 1.1, 0.235], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.035, 1.1, 0.245], bend: [1, -0.6, 0.1] }; emberWant = 0;
    // (the briar lets go of him: each cane falls, and where it lay there are petals)
    for (const c of canes) if (c.i < canesN && !c.furled && t > 0.5 + c.i * 0.22) { c.furled = true; for (let j = 4; j <= SEG; j += 3) petals(c.p[j].clone(), 3, 2.5, 0.2); splinters(c.p[SEG].clone(), 4, 4); say('lash', { p: c.p[SEG].clone(), big: 0.3 }); }
    body.own.uFuse.value = smooth(t, 1.6, 2.8) * 0.6;
    physics(dt); feetFrame(dt); dress(dt);
    if (t > 3.0 && !endFor) { endFor = 1; const p = mid(V()); petals(p, 50, 6, 0.8); white = Math.max(white, 0.2); gone = 0.01; hud?.show(false); hud?.end(true); say('gone', { p }); }
    if (gone > 0) { gone = Math.min(1, gone + dt * 1.4); if (Math.random() < dt * 26 && gone < 0.9) petals(bodyAt(rnd(0.4), Math.random() * 1.6, rnd(0.3)), 1, 1.5, 0.1); }
    if (t > 7.4) { hud?.end(false); api.clear(); }
  }
  /** He has felled whoever called him: he turns from them, and the ground takes him back. */
  function depart() {
    if (phase !== 'fight') return;
    dropHeld(); phase = 'depart'; t = 0; act = null; floatH = 0; floating = false; hover = 0; grounded = true; me.pos.y = ground(me.pos.x, me.pos.z); viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); body.root.visible = true;
    for (const c of canes) c.job = null;
    say('depart', { p: me.pos.clone() }); cine.at = me.pos.clone(); cine.sank = false;
  }
  function departFrame(dt) {
    t += dt;
    stance(dt); phase2 = false; emberWant = 0.12;
    if (t < 0.9) yaw += dt * 3.2;
    for (const c of canes) if (t > 0.6 + c.i * 0.12) c.furled = true;
    if (t > 1.2 && !cine.sank) { cine.sank = true; erupt(cine.at, 2.2, { n: 14, h: 2.6, stay: 1.6, power: 0 }); }
    const g = ground(cine.at.x, cine.at.z);
    me.pos.set(cine.at.x, g - 2.2 * ease((t - 1.3) / 1.4), cine.at.z); vel.set(0, 0, 0); grounded = true;
    feetFrame(dt); dress(dt);
    if (t > 2.5) hud?.show(false);
    if (t > 3.0) api.clear();
  }

  // ===================================================================================== each frame
  const api = {
    entity: me,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    get busy() { return phase !== 'idle'; },
    get label() { return 'Ansel'; }, get tip() { return ''; },
    toggle() { return false; },
    get life() { return life / lifeMax; },
    get charge() { return phase === 'ritual' ? clamp(held / COMMIT, 0, 1) : 0; },
    get locked() { return lockK || (grabLock && foe === you); },
    /** Whoever plays, in his briar: { lean } how they lie, turned so about their middle; null when it has not got them. */
    get carried() { return carry.k > 0.002 ? carry : null; },
    get chained() { return false; },
    get pace() { return 1; }, get fov() { return fovShown; },
    get shake() { return Math.min(1.2, foe === you ? shake : shake * 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32)); }, get white() { return foe === you ? white : 0; },
    /** The instant held, in his colours (main.js gives it to the page). */
    get frame() { return held3.left > 0 ? held3 : null; },
    /** How dim the day is by what he does (the Thicket; his garden), 0 to 1; and its colour: the dark of a rose. */
    get dark() { return Math.max(dark, dom.dark); },
    get tint() { return dom.dark > dark ? [0.62, 0.05, 0.09, 0.34] : [0.4, 0.04, 0.08, 0.3]; },
    /** His garden: where it is, how wide, how far risen. */
    get garden() { return dom.on ? { centre: dom.C, radius: dom.R, k: dom.k, live: dom.live } : null; },
    get at() { return me.pos; },
    view,
    /** For the tools: how often he has bound Mahoraga, been in his hand, met his blade, had a great briar cut by it, and cut him. */
    get versus() { return { bound: bindN, clutched: fistN, clashes: clashN, chopped: choppedN, cut: cutN, binding: Boolean(boundHim), inHand: Boolean(inFist) }; },
    get debug() { return { foe: foe === you ? 'you' : foe.name, phase, act: act ? `${act.kind} ${act.t.toFixed(2)}` : '-', stage: act?.stage ?? '', life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, two: phase2, canes: canes.filter((c) => c.shown > 0.5).length, busy: canes.filter((c) => c.job).length, spikes: spikes.list.length, has: grabLock, fed: fedN, hang: +floatH.toFixed(1), garden: dom.on ? +dom.t.toFixed(1) : 0, dark: +Math.max(dark, dom.dark).toFixed(2) }; },
    get body() { return body; },
    /** (for trying it: his canes, each { p: its points, len, job }) */
    get canes() { return canes; },
    hold(down, dt, realDt, feet0, way) {
      if (phase === 'idle') { if (!down || cool > 0 || !prepared) return; start(feet0, way); }
      if (phase !== 'ritual') return;
      if (!down) { fizzle(); return; }
      held += realDt; caster.copy(feet0);
      while (step < SAID.length && held >= SAID[step]) { say('word', { n: step }); step++; hud?.words(WORDS, step, ['', '', 'name']); }
      if (held >= COMMIT) commit();
    },
    cancel() { if (phase === 'ritual') fizzle(); },
    attach() {},
    sunder(sheet, kind, amount) { return sunder(sheet, kind, amount); },
    /** One cut of the Cleave's barrage, from a to b as the eye sees it: his great briars are cut by it wherever it crosses them. Says how many. */
    cut(eye, a, b) {
      const va = a.clone().sub(eye), vb = b.clone().sub(eye), n = V().crossVectors(va, vb); if (n.lengthSq() < 1e-8) return 0; n.normalize();
      const e1 = va.clone().normalize(), e2 = V().crossVectors(n, e1).normalize();
      // (only what is where the cut is: from a little before the nearer end of it to a little past the farther)
      const la = va.length(), lb = vb.length();
      return cutVines({ eye: eye.clone(), n, e1, e2, theta: Math.atan2(vb.dot(e2), vb.dot(e1)), reach: Math.max(la, lb) + 1, near: Math.min(la, lb) - 1.8, far: Math.max(la, lb) + 1.8 }, 0.03, false);
    },
    /** (for trying it: a great briar out of the ground there, after them) */
    vine(x, z, o) { return Boolean(vineUp(V(x, 0, z), o)); },
    /** (for the tools: the briars themselves; and all of them gone at once) */
    get vinesRaw() { return vines; }, clearVines() { vinesClear(); },
    /**
     * (for the tools: what is coming, as it is marked. Each place: its middle, how wide, its inner edge if it is a
     * ring, whether it is settled and for how long it has been, and how long until what it tells of comes (s). And
     * each ring going out along the ground: how far it has gone, how fast, how far it goes.)
     */
    get aims() {
      const out = [];
      for (const k of marks) if (k.on && k.threat) out.push({ kind: k.threat, c: [k.m.position.x, k.m.position.z], r: k.r, inner: k.inner, set: k.set, since: k.setFor, left: k.life - k.t });
      for (const s of shocks) out.push({ kind: 'wave', c: [s.p.x, s.p.z], r: s.r, far: s.far, speed: s.speed, over: SWEEP.over });
      return out;
    },
    get lastBlow() { return lastBlow; },
    /** (for trying it: a slight briar up out of the ground there, as he calls them up the whole fight) */
    sprout(x, z) { return Boolean(vineUp(V(x, 0, z), { burst: SPROUT.r, tell: SPROUT.tell, hurt: SPROUT.hurt })); },
    /** (for looking at them: how many marks there are, and how many are settled) */
    get drawn() { return { marks: marks.filter((k) => k.on).length, set: marks.filter((k) => k.on && k.set).length }; },
    get vines() { return vines.filter((v) => v.on).map((v) => ({ state: v.state, n: v.n, cut: v.solid, log: v.log, rn: v.rn, at: v.log ? [+v.C.x.toFixed(2), +v.C.y.toFixed(2), +v.C.z.toFixed(2)] : null, asleep: v.asleep, face: v.log ? [...v.rp[0].clone().applyQuaternion(v.Q).add(v.C).toArray(), ...v.cn.clone().applyQuaternion(v.Q).negate().toArray()].map((x) => +x.toFixed(2)) : null, high: v.log ? +Math.max(...Array.from({ length: v.rn }, (_, j) => { const q = v.rp[j].clone().applyQuaternion(v.Q).add(v.C); return q.y - ground(q.x, q.z); })).toFixed(2) : 0, head: [+v.head.x.toFixed(1), +v.head.y.toFixed(1), +v.head.z.toFixed(1)] })); },
    gash(a, b, deep) { gash(a, b, deep); },
    slashed() { return false; },
    shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; },
    harm(kind, amount, at = null, dir = null, push = 0, lift = 0) { takes({ kind, amount, at, dir, push, lift }); },
    marks() { return me.alive && body ? [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())] : []; },
    /** (for trying it: what he does next) */
    force(kind, o = {}) { if (phase !== 'fight') return; if (kind === 'clutched') { const him = giant(); if (him?.clutch?.(me)) begin('clutched', { dur: 99, air: true }); } else if (kind === 'second') { life = LIFE * 0.5; takes({ kind: 'slash', amount: 1 }); } else if (kind === 'thicket') begin('thicket', { stage: 'root', ...o }); else if (kind === 'greatmaul') begin('greatmaul', { stage: 'raise', ...o }); else if (kind === 'garden') { dom.seen = phase2 ? 2 : 1; begin('garden'); } else if (kind === 'seen') dom.seen = 2; else begin(kind, { stage: 'start', ...o }); },
    set still(v) { still = Boolean(v); },
    /** (for looking at him: hung from his canes though he does nothing) */
    set aloft(v) { aloft = Boolean(v); },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); phase = 'fight'; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      me.alive = false; entities.remove(me);
      phase = 'idle'; t = 0; act = null; floatH = 0; floating = false; hover = 0; lockK = false; viewWant = 0; viewT = 0; fovShown = 0; view.k = 0; cineFov = 0; endFor = 0; gone = 0; white = 0; dark = darkWant = 0;
      queue.length = 0; me.solid = true; shocks.length = 0; held3.left = 0;
      dropHeld(); canesClear(); spikes.clear(); vinesClear(); domEnd(); dom.seen = 0; carry.k = 0; carry.hold = 0;
      for (const k of marks) { k.on = false; k.m.visible = false; }
      if (body) { body.root.visible = false; body.own.uGone.value = 0; body.own.uFuse.value = 0; body.ghostsClear(); }
      phase2 = false; lifeMax = LIFE; canesN = 4; foe = you; foeFor = 9; struckBy = null; if (you.most !== 100) you.most = 100;
      hud?.two(false); hud?.name(HP_NAME); hud?.show(false); hud?.quiet(); hud?.end(false);
      for (const k in cine) delete cine[k];
      cool = 0.6;
    },
    update(dt, realDt) { clock.value += dt; clockT += dt; held3.left = Math.max(0, held3.left - realDt); frame(dt, realDt); },
  };
  function frame(dt, realDt) {
    cool = Math.max(0, cool - realDt);
    carry.hold = Math.max(0, carry.hold - realDt); if (carry.hold > 0) carry.on = true;
    carry.k = clamp(carry.k + (carry.on ? realDt * 9 : -realDt * 3), 0, 1); carry.on = false; carry.lean.identity().slerp(carry.want, ease(carry.k));
    shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
    dark += (darkWant - dark) * Math.min(1, realDt * (darkWant > dark ? 1.6 : 2.4));
    viewT = clamp(viewT + (viewWant > viewT ? realDt / 0.8 : -realDt / 0.95), 0, 1); view.k = viewT * viewT * (3 - 2 * viewT);
    fovShown += (cineFov - fovShown) * Math.min(1, realDt * 5);
    queueFrame(dt); marksFrame(dt); spikes.frame(dt); shocksFrame(dt); vinesFrame(dt); domFrame(dt);
    if (!body) return;
    body.own.uHit.value = hitK;
    if (phase === 'ritual') { viewWant = 0; return; }
    if (phase === 'summon') { summonFrame(dt); return; }
    if (phase === 'fall') { fallFrame(dt); return; }
    if (phase === 'depart') { departFrame(dt); return; }
    if (phase !== 'fight') return;
    t += dt;
    body.own.uAnger.value = phase2 ? 0.12 + 0.2 * smooth(1 - life / lifeMax, 0.4, 0.9) : 0;
    hud?.life(clamp(life / lifeMax, 0, 1));
    if (you.felled) { depart(); return; }
    chooseFoe(dt);
    shrineFrame(dt);
    for (const k in coolOf) coolOf[k] -= dt;
    emberWant = phase2 ? 0.85 : 0.12;
    stance(dt);
    const T = tPos(), d = flatTo(foe);
    if (!act && still) yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 6);
    else if (!act) {
      idleFor -= dt;
      // (between one thing and the next: he turns to them, and comes on; as he is first, at a walk; after, at a run)
      yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 7);
      if (phase2 ? d > 3 : d > 6.5) walkToward(T, phase2 ? (floating ? STRIDE : RUN) : WALK, dt);
      if (idleFor <= 0 && (grounded || floating)) { idleFor = phase2 ? 0.1 + 0.15 * Math.random() : 0.3 + 0.35 * Math.random(); choose(); }
    }
    if (act) actFrame(dt);
    // (thrown through the air at them, he is not in their way: they can go under him, out of where he will come down)
    me.solid = !(act?.kind === 'pounce' && act.stage === 'fly');
    if (!still) { ambient(dt); sprouts(dt); }
    if (act?.kind !== 'thicket' && act?.kind !== 'greatmaul' && act?.kind !== 'ascend' && darkWant > 0) darkWant = 0;
    floatFrame(dt);
    physics(dt);
    feetFrame(dt);
    dress(dt);
  }
  return api;
}
