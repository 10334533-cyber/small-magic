// Magic: a meadow, seen through the eyes of whoever is walking in it, staff in hand.
//   ?capture       no clock: window.lab.step(dt, n) advances it (for stills and films)
//   ?patch-test=1  as Patch's test opens it: it begins by itself once loaded, never pauses, and reads no controller;
//                  the rival walks about and never attacks, so whoever is walked by the test's keys is never down
//   ?nostaff       the staff is not drawn
//   ?marks         a burnt patch and a frozen one by the start
//   ?noruin        no ruin (the thing there is to break), and so no physics
//   ?sandbox       no duel: the meadow as it was, with all eight spells and the buildings, and a wizard who rehearses
//   ?bot=0..1      how well the other wizard fights (0.2)
//   ?calm          the other wizard begins calm: he moves and never attacks
//   ?asleep        he begins still: he stands where he is and does nothing (T goes round: fights, calm, still)
//   ?nowizard      no wizards: neither the one by the start nor your own
//   ?still         the wizard by the start stands still (for stills of him)
//   ?first         begins seen through your own eyes, not from behind your wizard (V changes the view)
import { createTraining } from './training.js';
import * as THREE from 'three';
import { createAir, SUN } from './air.js';
import { clearDusk } from './dusk.js';
import { createWorld } from './meadow/world.js';
import { createStaff } from './staff.js';
import { createPage } from './page.js';
import { GRADES, gradeNamed, qualityOf } from './quality.js';
import { cardLine, findCards, tidy as tidyCard } from './cards.js';
import { Walker } from './player.js';
import { Input } from './input.js';
import { createFx } from './fx.js';
import { createFire } from './fire.js';
import { createFlames } from './flames.js';
import { createBeam } from './beam.js';
import { createRuin } from './ruin.js';
import { createBlast } from './blast.js';
import { createHole } from './hole.js';
import { createTwister } from './twister.js';
import { createSpells, SPELLS, COLOSSUS } from './spells.js';
import { binds, createControlsUI, escapeKeyLabel } from './binds.js';
import { createSound } from './sound.js';
import { createTime } from './time.js';
import { spellBar, medallion } from './hud.js';
import { loadWizard, rehearse } from './wizard.js';
import { createDuel, RULES } from './duel.js';
import { createNet } from './net.js';
import { createMenu } from './menu.js';
import { createMusic, createChant, createBossMusic } from './music.js';
import { createGather } from './gather.js';
import { createZenith } from './zenith.js';
import { createDoom } from './doom.js';
import { createBurden } from './burden.js';
import { KINDS, createPadMenu, glyph, kindOf, lastDevice, padActive, padNow, rumble, setLastDevice } from './pads.js';
import { createCleave } from './cleave.js';
import { createGiant } from './giant.js';
import { createLance } from './lance.js';
import { createBarrage } from './barrage.js';
import { createGojo } from './gojo.js';
import { createEarth } from './earth.js';
import { createLife } from './life.js';
import { createSigils } from './sigils.js';
import { createImpact } from './impact.js';
import { createMelee, MOVES as MELEE } from './melee.js';
import { createSky } from './sky.js';
import { createCloth } from './cloth.js';
import { createFigure } from './figure.js';
import { createMageFigure } from './mage-figure.js';
import { createLockOn } from './lockon.js';
import { createTouch } from './touch.js';
import { createDomain, DOMAINS } from './domain.js';
import { createVoidHold } from './void.js';
import { createGolem } from './golem.js';
import { createRival } from './rival.js';
import { createBarrier } from './barrier.js';
import { createZoltraak } from './zoltraak.js';
import { createGrid } from './grid.js';
import { createSlashes } from './slash.js';
import { createGuardian, STAND } from './guardian.js';
import { createEntities, createPlayer, reachOf } from './entities.js';
import { createMahoraga } from './mahoraga.js';
import { createLize } from './lize.js';
import { gates as modelGates } from './lize-body.js';
import { createKing } from './king.js';
import { createPenitent } from './penitent.js';
import { createCarmilla } from './carmilla.js';
import { createBook } from './book.js';
import { CITY, PLACE, VALE, goTo } from './place.js';
import { COFFEE, CREDITS, NAME, coffeePage, copyLink, followPage } from './about.js';
import { createBoards, boardPage, wonText as wonSaid } from './boards.js';
import { createPerf } from './perf.js';
import { telemetry } from './telemetry.js';
import { account, dayBoss } from './account.js';
import release from '../patch.json';

const q = new URLSearchParams(location.search);
// (how much of the meadow this machine is given: quality.js)
// (what Settings says of it, and what the game came to for itself last time, are read before anything is made)
// (a phone, played by its screen alone: it begins at the least of them, and is not made to find that out by long frames)
const phone = (navigator.maxTouchPoints ?? 0) > 0 && Boolean(globalThis.matchMedia?.('(pointer: coarse)').matches) && !globalThis.matchMedia?.('(any-pointer: fine)').matches;
const grade = (() => { let kept = {}, found = null; try { kept = JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}'); found = localStorage.getItem('small-magic.grade'); } catch { /* nothing kept */ } return qualityOf(q, kept.quality ?? 'auto', found ?? (phone ? 'low' : null)); })();
const capture = q.has('capture'), testing = q.has('patch-test');
// How many points of picture to a point of the page. A phone's page is a third of its screen each way (three of the
// screen's points to one of the page's), so that the measure's own count, made for a PC's screen, drew a sixteenth of
// what the phone can show, and he said so: « aussi le fait que le jeu soit flou c'est bizarre, en low » (2026-12-07;
// his film had 601 by 288 on a screen some 2500 wide). There a measure may ask for `PHONE_RATIO` of the page's points
// at the least, before its own share of them is taken: 1.5, and at the low measure 1.125 (954 by 441 on his).
const PHONE_RATIO = 1.5;
const pixelRatio = () => Math.min(devicePixelRatio, phone ? Math.max(grade.ratio, PHONE_RATIO) : grade.ratio) * grade.scale;
// ?dev: what is there for making the game, kept from players: the rule sets (a Rules page, the keys 5 to 0 and their name
// under the round), the rival calmed or stilled with T, and Settings' menu sounds and looking about.
const dev = q.has('dev');
// What was chosen on the way in (launch.js), of the sandbox: its target dummy ('dummy', and what an address without
// it means), the rival ('rival'), or one of the four to be fought ('boss', and `boss` which: he is called at once).
const MODE = ['dummy', 'rival', 'boss'].includes(q.get('mode')) ? q.get('mode') : 'dummy', BOSS = q.get('boss');
// (who is fought, of those whose fight is fought once and has a board: one of the five, or the rival)
const FIGHT = MODE === 'rival' ? 'rival' : MODE === 'boss' ? BOSS : null;
if (dev) document.body.classList.add('dev');
// A duel, unless the sandbox is asked for: no buildings to break, and the duel's own spells in place of the sandbox's.
// (And unless there is no wizard to fight as: a copy of the repository has none, and is the sandbox. Said further down.)
let duelling = !q.has('sandbox') && !q.has('nowizard');
// What is missing from this copy, said where it is seen: one line at the foot of the page.
const lacking = [];
const lack = (text) => { lacking.push(text); const note = document.getElementById('note'); if (note) { note.textContent = lacking.join(' · '); note.hidden = false; } };
if (q.has('shot')) document.body.classList.add('shot');
if (!capture && !testing) telemetry.stage('loading', { mode: MODE, boss: BOSS || '', map: PLACE, phone, grade: grade.name, lang: document.documentElement.lang || 'en' });
const timings = {};
let mark = performance.now();
const lap = (name) => { const now = performance.now(); timings[name] = Math.round(now - mark); mark = now; };
const loading = document.getElementById('loading');
// The cover is over everything while the meadow is made, and until they begin.
const title = document.getElementById('title'), bar = document.getElementById('sigil');
if (capture) title?.remove();
let shown = true, loaded = false, told = 0.02, begun = capture, paused = false;
// (the title, where the game is a duel: the meadow is alive behind the menu, and seen from an eye that goes slowly by)
let titled = false, titleT = 0, leaveTitle = null, menuUp = false;
// (a menu over a game: what is typed and moved is the menu's, not the wizard's, whether or not the game has stopped)
let deaf = false, menu = null;
const titleEye = { position: new THREE.Vector3(), target: new THREE.Vector3() };
const say = (text) => { told = Math.min(0.95, told + 0.1); if (loading) loading.textContent = text; bar?.style.setProperty('--p', told); };
const turn = () => new Promise((resolve) => setTimeout(resolve, 0));
// If making the game fails, they are told so, and are not left looking at a circle that will never close.
let ready = false;
const failed = (e) => { if (ready || !loading?.isConnected) { telemetry.runtimeError(e?.type === 'unhandledrejection' ? 'rejection' : 'error'); return; } telemetry.loadFailed('error'); loading.textContent = 'Could not start: reload the page'; loading.classList.add('failed'); console.error('loading failed:', e?.reason ?? e?.error ?? e?.message ?? e); };
addEventListener('error', failed);
addEventListener('unhandledrejection', failed);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
// (Mahoraga cut in two is drawn as two halves of him, each cut off where the cut went: mahoraga.js)
renderer.localClippingEnabled = true;
renderer.setPixelRatio(capture ? 1 : pixelRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.autoClear = false;
// A browser with its hardware acceleration off draws on the processor: a frame takes seconds, and loading minutes.
// They are told what to change, at once, and nothing more is made. (?slow: go on all the same.)
let cardName = '';
{
  const gl = renderer.getContext(), named = gl.getExtension('WEBGL_debug_renderer_info');
  const card = cardName = named ? String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)) : '';
  if (!capture && !q.has('slow') && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(card)) {
    telemetry.loadFailed('software');
    if (loading) { loading.textContent = 'Turn on hardware acceleration in your browser'; loading.classList.add('failed'); }
    console.warn('drawn on the processor:', card);
    await new Promise(() => {});
  }
}
// (and whether a faster card stands in the machine unused, the browser drawing on the processor's own: found out
// while the rest is made, and said where it will be read: on the cover, as play begins, in Settings, on F3. cards.js)
let cards = null;
if (!capture) findCards(renderer.getContext(), q.has('twocards') ? q.get('twocards') || true : false).then((c) => { cards = c; if (c.unused) lack(cardLine(c)); if (c.unused || c.maybe) console.warn(`${cardLine(c)}. ${c.how}. ${c.more}`); }).catch(() => {});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
// (the shadows made only every so many frames, where a machine is given less: asked for by hand, below, before each such frame)
renderer.shadowMap.autoUpdate = grade.shadowEvery <= 1;
let shadowIn = 0;
document.getElementById('view').appendChild(renderer.domElement);
// Listened for from the start, not once loaded: the page may go fullscreen while the world is still being made.
const fitting = [];
let fitW = 0, fitH = 0;
function fitView() {
  fitW = innerWidth; fitH = innerHeight;
  const now = renderer.getSize(new THREE.Vector2());
  if (now.x !== innerWidth || now.y !== innerHeight) renderer.setSize(innerWidth, innerHeight);
  for (const fit of fitting) fit();
}
addEventListener('resize', fitView);

const scene = new THREE.Scene();
lap('start');
const air = createAir();
const world = await createWorld({ air, renderer, scene, say, turn, grade });
const camera = new THREE.PerspectiveCamera(world.fov, innerWidth / innerHeight, 0.12, world.far);
fitting.push(() => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
// ?marks: a burnt patch and a frozen one by the start, to see that the ground takes what magic will write to it
if (q.has('marks')) { world.mark(-5, 27, 4.5, 0, 1); world.mark(5.5, 26, 4.5, 1, 1); }
lap('world');

say('Taking up the staff');
await turn();
const walker = new Walker(world);
const staff = q.has('nostaff') ? null : createStaff({ air, atlas: world.atlas });
if (staff) { staff.resize(innerWidth / innerHeight); fitting.push(() => staff.resize(innerWidth / innerHeight)); }
// Wizards: the figure every player is seen as. One is your own, seen only when the view is from behind him (V);
// the other stands for another player, and for now goes through what a player does by himself, a few paces along the way.
const wizards = q.has('nowizard') ? null : await loadWizard({ air, world, scene }).catch((e) => { console.warn('no wizard:', e?.message ?? e); return null; });
// (no wizard in this copy: then there is no duel, and it is the sandbox whole, with its spells and its buildings)
if (duelling && !wizards) {
  duelling = false;
  lack('No duel here: the wizard is not in this copy (MISSING_ASSETS.md says how to get him)');
  console.info('Duel: none, since public/people/wizard.glb is not here. MISSING_ASSETS.md in the repo says what he is and how to get him. The sandbox plays as it is.');
}
// (no wizard in this copy: your own figure is one made here, so that the view from behind still has someone to be behind)
// (he is a sorcerer made for this game, with a cloak that swings: mage-figure.js; without his file, the plain figure of figure.js)
const mage = wizards || duelling || q.has('plain') ? null : await createMageFigure({ scene, air }).catch((e) => { console.warn('no sorcerer:', e?.message ?? e); return null; });
const other = wizards?.make() ?? null, me = wizards?.make() ?? (duelling ? null : mage ?? createFigure({ scene }));
if (other) { const s = world.start; other.place(s.x + Math.sin(s.yaw) * 7, s.z + Math.cos(s.yaw) * 7, s.yaw + Math.PI); }
const drill = other && !q.has('still') && !duelling ? rehearse(other, world) : null;
if (me) me.body.visible = false;
let third = !q.has('first');
// (what the spell in hand is doing, as the staff is told it: your own wizard is told the same)
const spellNow = { colour: '#58d8ff', power: 1, circle: 0, kick: 0 };
if (staff) {
  const cast0 = staff.cast, tip0 = staff.tip;
  staff.cast = (colour, power, circle, kick, dt, sides) => { spellNow.colour = colour; spellNow.power = power; spellNow.circle = circle; spellNow.kick = kick; cast0(colour, power, circle, kick, dt, sides); };
  // (seen from behind, a spell leaves the staff he holds, not the one before the eye)
  staff.tip = (eye, out) => (third && me ? me.held.heart(out) : tip0(eye, out));
}
const input = new Input(renderer.domElement, { pads: !capture && !testing && !q.has('nopad'), own: () => !deaf && !paused && !menu?.shown, duel: Boolean(duelling) });
input.groundedOf = () => walker.grounded;
// (a phone's screen: a stick, the look and the buttons drawn on it, there only once a finger is set down: touch.js)
const touch = capture || testing ? null : createTouch();
input.touch = touch;
const post = createPage(renderer, grade.samples);
const SHARP = Number(q.get('sharp') ?? 0.6);
const sharpen = () => { post.sharp = !capture && grade.scale < 1 ? SHARP : 0; };
sharpen();
/** The measure of quality is changed, now: by Settings, or by the game finding its frames long. */
function regrade(name) {
  if (grade.name === name) return;
  Object.assign(grade, gradeNamed(name));
  renderer.setPixelRatio(capture ? 1 : pixelRatio());
  post.samples = grade.samples; world.less(grade); sharpen();
  renderer.shadowMap.autoUpdate = grade.shadowEvery <= 1; shadowIn = 0; renderer.shadowMap.needsUpdate = true;
  fitView();
}
world.less(grade);
// With Settings at `auto`, the measure is found by trying: the scene as it stands is drawn ten times at a measure,
// shadows and all, each drawing waited for until the card has done it (so that is what a frame costs, whatever rate
// the screen keeps), and the quickest of the last eight is taken: a machine that has only just loaded has other
// things to do, and its frames then are longer than they will be (on a fast card, twice as long: taken by their
// average it was given less than it could draw). Over the most that measure may cost, the next down is tried (or
// the lowest at once, if it is far over). It is done afresh each visit, from the most, so a machine is never left
// with less than it can draw. Under a second on a slow machine, a tenth on a fast one.
const MOST = { high: 11.5, medium: 15 };
function costNow() {
  const gl = renderer.getContext(), px = new Uint8Array(4);
  let least = Infinity;
  for (let i = 0; i < 10; i++) {
    const t = performance.now();
    renderer.shadowMap.needsUpdate = true;
    world.sendMaps?.(renderer);
    post.render(scene, camera, null, SUN);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    if (i >= 2) least = Math.min(least, performance.now() - t);
  }
  return least;
}
function findGrade() {
  if (!grade.auto || capture || testing || document.visibilityState !== 'visible') return false;
  // (a phone: the least of them, and nothing found: what two frames of an empty meadow cost says little of what a
  // long fight asks of it; Settings can still say more)
  if (phone) { regrade(GRADES[GRADES.length - 1]); try { localStorage.setItem('small-magic.grade', grade.name); } catch { /* nowhere to keep it */ } return true; }
  // (always from the most: what was kept from an earlier visit is only what is drawn until this has been done)
  regrade(GRADES[0]);
  let c = costNow(), i = 0;
  while (i < GRADES.length - 1 && c > MOST[GRADES[i]]) { i = c > MOST[GRADES[i]] * 2.6 ? GRADES.length - 1 : i + 1; regrade(GRADES[i]); if (i < GRADES.length - 1) c = costNow(); }
  try { localStorage.setItem('small-magic.grade', grade.name); } catch { /* nowhere to keep it */ }
  return true;
}
// What it chose is said once, small, under the spells, for four seconds as play first begins: only where it chose less
// than all of it, and only with Settings at `auto` (who chose for themselves knows).
// (Before it, and for longer, if a faster card stands unused: that, which matters more.)
const gradeNote = { el: document.getElementById('grade-note'), at: 0, done: false, card: false, lasts: 4000, again: false };
function sayGrade(now) {
  if (gradeNote.done || !gradeNote.el) return;
  if (!gradeNote.at) {
    if (!begun || capture || testing) return;
    const card = gradeNote.card || !(cards?.unused || (cards?.maybe && grade.name !== GRADES[0])) ? '' : cardLine(cards);
    gradeNote.card = true;
    if (!card && (!grade.auto || grade.name === GRADES[0])) { gradeNote.done = true; return; }
    gradeNote.at = now; gradeNote.again = Boolean(card); gradeNote.lasts = card ? 12000 : 4000;
    gradeNote.el.textContent = card ? `${card} · see Settings` : `Quality: ${grade.name} · change in Settings`; gradeNote.el.hidden = false;
    requestAnimationFrame(() => gradeNote.el.classList.add('on'));
  } else if (now - gradeNote.at > gradeNote.lasts + 1200) { gradeNote.el.hidden = true; if (gradeNote.again) gradeNote.at = 0; else gradeNote.done = true; }
  else if (now - gradeNote.at > gradeNote.lasts) gradeNote.el.classList.remove('on');
}
const NUDGE_AT = 150, NUDGE_LATE = 270, NUDGE_LASTS = 11000, NUDGE_PER_DAY = 2;
const nudge = { el: null, play: 0, last: 0, at: 0, shown: false, done: false };
function nudgeAllowed() {
  try {
    const kept = JSON.parse(localStorage.getItem('grimoire.nudge') ?? 'null');
    return !(kept && kept.day === new Date().toISOString().slice(0, 10) && kept.n >= NUDGE_PER_DAY);
  } catch { return true; }
}
function nudgeCount() {
  try {
    const day = new Date().toISOString().slice(0, 10), kept = JSON.parse(localStorage.getItem('grimoire.nudge') ?? 'null');
    localStorage.setItem('grimoire.nudge', JSON.stringify({ day, n: kept?.day === day ? (Number(kept.n) || 0) + 1 : 1 }));
  } catch {}
}
function sayNudge(now) {
  if (nudge.done) return;
  if (capture || testing || duelling || !account.on) { nudge.done = true; return; }
  const dt = nudge.last ? Math.min(0.25, (now - nudge.last) / 1000) : 0;
  nudge.last = now;
  if (!nudge.at) {
    if (!account.isGuest) return;
    if (begun && !paused && !menuUp && document.visibilityState === 'visible') nudge.play += dt;
    const fighting = Boolean(foe?.started || versus?.started);
    if (nudge.play < NUDGE_AT || (fighting && nudge.play < NUDGE_LATE) || paused || menuUp || book?.shown) return;
    if (!nudgeAllowed()) { nudge.done = true; return; }
    nudgeCount();
    const el = nudge.el = document.createElement('div');
    el.id = 'nudge';
    el.innerHTML = '<b>Free Patch account: 4 more bosses, cloud saves, leaderboards</b><span>Sign in from the pause menu</span>';
    document.body.appendChild(el);
    nudge.at = now; nudge.shown = true;
    requestAnimationFrame(() => el.classList.add('on'));
  } else if (!account.isGuest || now - nudge.at > NUDGE_LASTS + 1200) { nudge.el?.remove(); nudge.el = null; nudge.done = true; }
  else if (now - nudge.at > NUDGE_LASTS) nudge.el?.classList.remove('on');
}
// And as a second look, in case that could not be done (the window was not being looked at as it loaded) or was wrong: in the first seconds of play, each time the middle frame of fifty is long (under about
// forty a second) twice running, the measure goes down one; what it comes to is kept for the next visit. Only while
// the window is being looked at: a window behind another is slowed by the browser, and that is not the machine.
const auto = { frames: [], slow: 0, left: 0 };
function autoGrade(ms) {
  if (!grade.auto || auto.left <= 0 || document.visibilityState !== 'visible' || !document.hasFocus()) return;
  auto.left--; auto.frames.push(ms);
  if (auto.frames.length < 50) return;
  const mid = auto.frames.sort((a, b) => a - b)[25]; auto.frames.length = 0;
  if (mid <= 24) { auto.slow = 0; return; }
  if (++auto.slow < 2) return;
  auto.slow = 0;
  const i = GRADES.indexOf(grade.name);
  if (i < 0 || i >= GRADES.length - 1) { auto.left = 0; return; }
  regrade(GRADES[i + 1]); auto.left = Math.max(auto.left, 400);
  telemetry.downgrade(grade.name);
  try { localStorage.setItem('small-magic.grade', grade.name); } catch { /* nowhere to keep it */ }
}

// magic: what is seen of it in the air, the fire that spreads by itself, and the spells
const fx = createFx(air);
scene.add(fx.group);
// things to break: what is built in the meadow, standing on Patch's destruction physics. Where there is no WebGPU, none.
// (They are raised before the fire is made: nothing grows through their paving, so nothing burns there.)
say('Raising the walls');
await turn();
const ruin = q.has('noruin') || duelling ? null : await createRuin({ air, meadow: world, scene, fx, say, turn, slowCard: Number(q.get('slowcard')) || 1, share0: grade.name === 'low' ? 0.6 : grade.name === 'medium' ? 1 : 2, rung0: grade.name === 'low' ? 1 : 0, lost: () => lack('The destruction stopped: reload the page') }).catch((e) => { console.warn('no buildings:', e); return null; });
if (ruin) world.blockers = (f) => { ruin.block(f); world.capBlock?.(f); };
// (in the city, what is built can be stood on: a roof come down on, a floor under it when the roof is gone, a car)
if (ruin && CITY) { const walk = world.walk.bind(world); world.walk = (x, z, y) => { const g = walk(x, z, y), t = y === undefined ? null : ruin.floor(x, z, y); return t !== null && t > g ? t : g; }; }
// (no WebGPU, or it failed: the meadow and the spells are all there, the buildings are not, and they are told why)
else if (!q.has('noruin') && !duelling) lack('No buildings here: this browser has no WebGPU');
lap('ruin');
const flames = createFlames(air);
scene.add(flames.mesh);
const fire = createFire({ world, air, fx, flames });
const spellsBar = spellBar(document.getElementById('spells'), SPELLS);
const beam = createBeam(air);
scene.add(beam.mesh);
// (the ground is dug where there are no duels: in one, both would have to see the same holes)
world.digs = !duelling && !q.has('nodig');
const blast = createBlast({ air, world, fx, fire, ruin, scene });
const hole = createHole({ air, world, fx, fire, ruin, scene });
const twister = createTwister({ air, world, fx, fire, ruin, scene });
const time = createTime({ air, world, fx, fire, ruin, blast, hole, twister, scene });
fitting.push(() => time.resize(innerHeight * renderer.getPixelRatio()));
// (the Cleave draws its stroke in the scene and runs its own instant; its sounds go to the sound, which is made further down)
const cutTip = document.getElementById('cut-tip');
const giant = staff && !duelling && COLOSSUS ? createGiant({ air, world, ruin, fx, scene, wizards, heard: (what, o) => sound?.cue(what, o) }) : null;
const cleave = staff && !duelling ? createCleave({ air, world, ruin, fx, scene, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
// (Hollow Purple as Oddava made it, his Void Lance: Draw and Spurn made one, thrown, and what it passes is gone; held on, its four lines said)
const purple = staff && !duelling ? createLance({ air, world, ruin, fx, fire, scene, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
// (the golem of stone west of the hamlet, which walks, and strikes: only where there is a hamlet to stand by)
const golem = staff && !duelling && ruin?.golem ? createGolem({ ruin, world, fx, walker, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
if (golem) time.watch('g', golem);
// (Defensive Magic: hexagons drawn in the air, in Frost's place)
/** The most the eye is ever shaken, whatever is going on and however many things at once (what each asks for is added, and it was without end). */
const SHAKE_MOST = 1.6;
const barrier = staff && !duelling ? createBarrier({ scene, camera, fx, quick: true, heard: (what, o) => sound?.cue(what, o) }) : null;
// (Zoltraak: circles drawn in the air that loose their beams one after another, in the Explosion's place)
const zoltraak = staff && !duelling ? createZoltraak({ scene, camera, world, ruin, fx, heard: (what, o) => sound?.cue(what, o) }) : null;
// (the Cleave's other button: a lattice of cuts, thrown; the rival throws it too)
const slashes = staff && !duelling ? createSlashes({ scene, ruin, world, fx, cleave, heard: (what, o) => sound?.cue(what, o) }) : null;
const grid = staff && !duelling ? createGrid({ scene, world, ruin, fx, heard: (what, o) => sound?.cue(what, o) }) : null;
// (the Domain: the parent's Shrine, the same as it is there, and Uro's Cloth of the Sky; its music the parent's too)
const domain = staff && !duelling ? createDomain({ air, world, fx, ruin, fire, scene, camera, cleave, heard: (what, o) => sound?.cue(what, o), thrift: () => grade.name.startsWith('low'), blackCut: (c, along, len) => barrage?.lay(c, along, len) }) : null;
const chant = domain && !q.has('nosound') && !q.has('nomusic') && !capture ? createChant({ ctx: () => sound?.ctx }) : null;
const gojo = staff && !duelling ? createGojo({ air, world, fx, ruin, scene, heard: (what, o) => sound?.cue(what, o) }) : null;
// Blue made as the parent's Gather is (gather.js, `blue`): held, a dark bead opens where it is aimed, and the meadow
// goes up to it in slabs, stones and trees, and is made into a ball; let go, it falls (the sandbox's: not in a duel)
// Zenith (zenith.js, from the game this one was made from): a sun made over the staff, that carries whoever cast it
// into the sky and is thrown where they look. Its sounds are not made here yet: its throw and its landing are said
// with fire's.
const zenith = staff && !duelling ? createZenith({ air, world, fx, ruin, scene, fire, heard: (what, o) => { if (what === 'sunThrow') sound?.cue('fireThrow', { charge: 1 }); else if (what === 'sunImpact') { sound?.cue('fireBurst', { p: new THREE.Vector3(o.x, o.y, o.z), big: 1, water: false }); sound?.cue('golem', { what: 'slam' }); } } }) : null;
// Doom (doom.js): a red hole held open in the sky over a place, that takes what is under it, and shut. This game's
// own: a spell that is cast and aimed, and not the scene of that name. Its sounds are not made yet: said with others'.
const doom = staff && !duelling ? createDoom({ air, world, fx, ruin, scene, heard: (what, o) => { if (what === 'doomOpen') { sound?.cue('windThrow', { charge: 1 }); sound?.cue('golem', { what: 'slam' }); } else if (what === 'doomShut') { sound?.cue('fireBurst', { p: new THREE.Vector3(o.x, o.y, o.z), big: 1, water: false }); sound?.cue('golem', { what: 'slam' }); } } }) : null;
const blueMoon = gojo ? createGather({ air, world, fx, ruin, scene, fire, blue: true, heard: (what, o) => sound?.cue(what, o) }) : null;
const earth = staff && !duelling ? createEarth({ scene, world, ruin, fx, camera, heard: (what, o) => sound?.cue(what, o) }) : null;
// Whoever is in the meadow and can be struck (entities.js, the parent's from Oddava's game): whoever plays, and what is
// called into it. The Ten Shadows call the first such thing: the Divine General, who is not theirs until they have
// brought him down (mahoraga.js).
const entities = createEntities();
const player = entities.add(createPlayer({ walker, heard: (what, o) => sound?.cue(what, o) }));
const BOSS_MODELS = { lize: ['./models/lize.bin'], king: ['./models/king.bin'], briar: ['./models/penitent.bin'], carmilla: ['./models/carmilla-winged.bin', './models/carmilla.bin'] };
const bossGates = new Map();
if (!q.has('allbosses') && !capture && !q.has('nopad')) for (const [k, urls] of Object.entries(BOSS_MODELS)) if (!(MODE === 'boss' && BOSS === k)) { let open = null; const shut = new Promise((r) => { open = r; }); for (const u of urls) modelGates.set(u, shut); bossGates.set(k, open); }
const wantBoss = (k) => { const open = bossGates.get(k); if (open) { bossGates.delete(k); open(); } };
const mahoraga = staff && !duelling ? createMahoraga({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => sound?.cue(what, o), spells: { blast, hole, twister, purple, atomic: null, cleave, time }, grade, compile: (o) => renderer.compileAsync(o, camera, scene) }) : null;
// (his wheel carried for him by whoever has tamed him, and he called before them as their protector: burden.js)
const burden = mahoraga ? createBurden({ mahoraga, player, walker, scene, air, fx, heard: (what, o) => sound?.cue(what, o), tally: (part) => { if (!life?.harm) return false; life.hurt('you', part * life.most, null, 0); return true; }, downed: () => Boolean(life?.harm && life.isDown('you')) }) : null;
const BURDEN_AT = SPELLS.findIndex((x) => x.key === 'burden');
// (Lize, called as he is: lize.js)
const lize = staff && !duelling ? createLize({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => sound?.cue(what, o), spells: { blast, hole, twister, purple, time }, compile: (o) => renderer.compileAsync(o, camera, scene) }) : null;
// (Gilgamesh, the golden king, called as she is: king.js)
const king = staff && !duelling ? createKing({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => sound?.cue(what, o), mahoraga, compile: (o) => renderer.compileAsync(o, camera, scene) }) : null;
// (Brother Ansel, the Penitent, and the briar in him, called as they are: penitent.js)
const briar = staff && !duelling ? createPenitent({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => sound?.cue(what, o), compile: (o) => renderer.compileAsync(o, camera, scene) }) : null;
// (Carmilla of the Crimson Court, and her Masquerade, called as they are: carmilla.js)
const carmilla = staff && !duelling ? createCarmilla({ air, world, ruin, fx, fire, scene, camera, walker, entities, player, heard: (what, o) => sound?.cue(what, o), compile: (o) => renderer.compileAsync(o, camera, scene) }) : null;
{ const was = world.blockers; world.blockers = (f) => { was?.(f); entities.block(f); }; }
// The ward (barrier.js) stands between whoever plays and all that is done to them, whoever does it: a blow, a cut
// thrown, fire, a hand that would take hold of them. What comes from the far side of a cell of it is stopped there,
// and the cell is struck for it. All but the greatest things (the world-cutting slash, whatever takes a third of
// their life at a stroke): those go through, and the ward about them is gone.
if (barrier) {
  const chest = new THREE.Vector3(), from = new THREE.Vector3(), at = new THREE.Vector3();
  const takes = player.takes.bind(player), burn = player.burn.bind(player), hold = player.hold.bind(player), fend = player.fend.bind(player);
  let holdUntil = 0;
  const nowS = () => performance.now() * 0.001;
  const wardFrom = (by, where, hitDir, much) => {
    chest.set(walker.feet.x, walker.feet.y + 1.1, walker.feet.z);
    let i = -1;
    if (by?.pos) {
      from.set(by.pos.x, by.pos.y + Math.min(2.4, 0.6 * (by.height ?? 2)), by.pos.z);
      i = barrier.between(from, chest, much);
      if (i >= 0) return i;
    }
    if (where && where.distanceToSquared(chest) > 0.16) {
      from.copy(where);
      i = barrier.between(from, chest, much);
      if (i >= 0) return i;
    }
    if (hitDir && hitDir.lengthSq() > 1e-4) {
      from.copy(chest).addScaledVector(hitDir, -2.5);
      i = barrier.between(from, chest, much);
      if (i >= 0) return i;
    }
    return barrier.between(chest, chest, much);
  };
  const spark = (i) => { barrier.where(i, at); for (let k = 0; k < 10; k++) fx.spawn({ kind: 3, x: at.x, y: at.y, z: at.z, vx: fx.rnd(4), vy: fx.rnd(4), vz: fx.rnd(4), life: 0.3 + 0.2 * Math.random(), size: [0.1, 0.03], colour: [0.6, 1, 1] }); };
  player.takes = (h) => {
    const amount = h.amount ?? 0, great = h.big || amount > 0.34 * player.most;
    if (great) { chest.set(walker.feet.x, walker.feet.y + 1.1, walker.feet.z); barrier.ball(chest, 2.8); }
    else if (amount > 0 || (h.push ?? 0) > 0) { const i = wardFrom(h.from, h.at, h.dir, Math.max(0.5, Math.min(2.5, amount / (player.most * 0.1)))); if (i >= 0) { spark(i); return; } }
    if (life?.harm) { if (player.ward?.(h)) return; if (amount > 0) life.hurt('you', amount * 0.6, null, 0); takes({ ...h, amount: 0 }); return; }
    takes(h);
  };
  player.burn = (n, by) => { if (!player.held) { const i = by ? wardFrom(by, null, null, 0.25) : wardFrom(null, at.set(walker.feet.x, walker.feet.y - 0.9, walker.feet.z), null, 0.2); if (i >= 0) return; } burn(n, by); };
  player.hold = (by) => { if (nowS() < holdUntil) return false; const i = wardFrom(by, null, null, 2.5); if (i >= 0) { spark(i); holdUntil = nowS() + 0.7; return false; } return hold(by); };
  player.fend = (by) => { if (fend(by)) return true; if (nowS() < holdUntil) return true; const i = wardFrom(by, null, null, 2.5); if (i >= 0) { spark(i); holdUntil = nowS() + 0.7; return true; } return false; };
}
// Your life against him, shown under the spells while something in the meadow is against you or you are still hurt;
// and the edges of the view red a moment when you are struck (Oddava's bar: the rival's fight keeps its own, life.js).
let rumbleEnabled = false;
const buzz = (strong = 0.4, weak = 0.2, ms = 90) => { if (rumbleEnabled) rumble(strong, weak, ms, true); };
const lifeShow = (() => {
  const el = document.getElementById('mylife'), hurt = document.getElementById('myhurt');
  if (!el || duelling) return null;
  const left = el.querySelector('.left'), lost = el.querySelector('.lost');
  let shownK = -1, on = false, hitsWas = 0, red = 0;
  return (dt) => {
    // (against the rival, whose fight keeps its own count of their life (life.js): that one, in this same bar)
    const duelK = life?.harm ? life.hp('you') / life.most : -1;
    const k = duelK >= 0 ? Math.max(0, Math.min(1, duelK)) : Math.max(0, Math.min(1, player.life / player.most)), want = duelK >= 0 || entities.list.some((e) => entities.hostile(player, e)) || k < 0.999 || player.felled;
    if (want !== on) { on = want; el.classList.toggle('on', on); }
    if (Math.abs(k - shownK) > 0.002) { shownK = k; left.style.transform = `scaleX(${k})`; lost.style.transform = `scaleX(${k})`; el.classList.toggle('low', k < 0.3); }
    if (player.hits !== hitsWas) { hitsWas = player.hits; red = 1; buzz(0.65, 0.35, 130); }
    red = Math.max(player.felled ? 0.6 : 0, red - dt * 1.8);
    if (hurt) hurt.style.opacity = red.toFixed(3);
  };
})();
// Whatever is against them has its name and its life at the foot of the view (Mahoraga's, Sister Lize's, Gilgamesh's:
// each made by its own, all in the one place). When there are several they stand one over another, in the order
// they came, the first lowest; and what is said (the words of a summoning) stands over all of them.
const barsStack = (() => {
  if (typeof document === 'undefined') return null;
  // (whoever is fought is named at the head of the view now, their life a line under the name: every one of them, by
  // this one rule over each one's own; and where two are out, the second under the first)
  const css = document.createElement('style'); css.textContent = '#mh, #lz, #kg, #pn, #cm, #rv { bottom: auto !important; top: 2.6vh; transition-property: opacity, top; }'; document.head.appendChild(css);
  const ids = ['rv', 'mh', 'lz', 'kg', 'pn', 'cm'], order = [];
  let wait = 0;
  return (dt) => {
    wait -= dt; if (wait > 0) return; wait = 0.2;
    for (const id of ids) { const on = Boolean(document.getElementById(id)?.classList.contains('on')), i = order.indexOf(id); if (on && i < 0) order.push(id); else if (!on && i >= 0) order.splice(i, 1); }
    let up = 0, over = 0;
    for (const id of order) { const el = document.getElementById(id); el.style.top = up > 0 ? `calc(2.6vh + ${up.toFixed(0)}px)` : ''; over = up; up += el.offsetHeight + innerHeight * 0.02; }
    for (const id of ids) { const el = document.getElementById(id); if (el && !order.includes(id)) el.style.top = ''; }
    document.documentElement.style.setProperty('--bars-h', up > 0 ? `${Math.ceil(up)}px` : '0px');
  };
})();
// (the Cleave's other button: a barrage of black cuts, faster and faster, that drive back what they strike)
const barrage = staff && !duelling ? createBarrage({ scene, ruin, fx, heard: (what, o) => sound?.cue(what, o) }) : null;
// Which spells the staff carries, and on which keys (the bar), is the player's to choose in the book of spells, and is
// kept from one visit to the next, by the names the spells go by in the code.
const keptBar = !capture && !testing;
let carried = null;
try { const kept = keptBar ? JSON.parse(localStorage.getItem('grimoire.bar') ?? 'null') : null; if (Array.isArray(kept)) carried = kept.map((id) => (id === 'blue' || id === 'red' ? 'limitless' : id)).filter((id, i, all) => all.indexOf(id) === i).map((id) => SPELLS.findIndex((x) => x.key === id)).filter((i) => i >= 0 && !account.bossLocked(SPELLS[i]?.key)); } catch {}
const onBar = (bar) => { spellsBar.set(bar); book?.set(bar); telemetry.barEdit(); if (keptBar) { try { localStorage.setItem('grimoire.bar', JSON.stringify(bar.map((i) => SPELLS[i].key))); } catch {} account.saveProgress(); } };
const spells = staff && !duelling ? createSpells({ carried, onBar, own: () => !book?.shown && !deaf && !paused && !menu?.shown && begun, zenith, doom, burden, briar, carmilla, king, lize, barrage, mahoraga, entities, earth, gojo, blueMoon, world, air, fx, fire, staff, beam, ruin, blast, hole, twister, time, cleave, giant, purple, domain, barrier, zoltraak, grid, camera, walker, dom: renderer.domElement, onSelect: (i) => { spellsBar.select(i); book?.show(i); telemetry.selectSpell(SPELLS[i]?.key); } }) : null;
spellsBar.select(spells?.selected ?? 0);
// The book of spells (book.js, from Oddava's game): the wizard's notebook, with his list of every spell and his study of
// the one pointed at, what it does and how it is cast. Tab opens it (held, or struck and left up); the mouse moves a
// point of light over it, and a click takes up the spell it is on. There are more spells than keys: those carried
// hang from it on ribbons; one that is on no key is put on one by the wheel of keys, which a click on it brings up to
// ask which (or the right button held on any spell, or a number key pressed over it).
const slotLabels = () => binds.slotCodes().map((_, i) => binds.shortLabel(`slot${i + 1}`));
let wheelHeld = false;
const book = spells ? createBook({ box: document.getElementById('book'), spells: SPELLS, bar: spells.bar, keys: slotLabels(), tie: (slot, i) => { if (account.bossLocked(SPELLS[i]?.key)) { openUnlock(SPELLS[i].key); return; } spells.carry(slot, i); }, locked: (i) => account.bossLocked(SPELLS[i]?.key), onLocked: (i) => { if (SPELLS[i]) openUnlock(SPELLS[i].key); }, runes: world.atlas?.image, heard: (what) => sound?.cue('menu', { what: what === 'open' ? 'move' : what }) }) : null;
const cleanGuestBar = () => {
  if (!spells || !account.isGuest) return;
  for (let slot = 0; slot < spells.bar.length; slot++) {
    if (!account.bossLocked(SPELLS[spells.bar[slot]]?.key)) continue;
    const freeIdx = SPELLS.findIndex((s, idx) => !account.bossLocked(s.key) && !spells.bar.includes(idx));
    if (freeIdx >= 0) spells.carry(slot, freeIdx);
  }
  if (account.bossLocked(SPELLS[spells.selected]?.key)) spells.select(spells.bar[0]);
};
cleanGuestBar();
// (what the book gives back is taken up, if it is not in hand already: -1 is nothing chosen)
// (what is written under the book of spells, by what is in hand: keys and a mouse, or a phone's screen)
const BOOK_TOLD = {
  keys: ['Release the book key over a spell to take it · Right-click: choose its key', 'Click: take it · Right-click: choose its key · Press the book key to close', 'Move to a key and let go · or press that key', 'Click a key on the wheel, or press it · click away to leave it'],
  pad: (G) => [`${G('dpad')} / ${G('ls')} move &middot; ${G('l1')} ${G('r1')} page &middot; ${G('south')} take &middot; ${G('west')} key &middot; ${G('east')} close`, `${G('dpad')} / ${G('ls')} move &middot; ${G('l1')} ${G('r1')} page &middot; ${G('south')} take &middot; ${G('west')} key &middot; ${G('east')} close`, 'Flick to a key, and let go', 'Click a key', `${G('dleft')} ${G('dright')} pick a slot &middot; ${G('south')} bind &middot; ${G('east')} cancel`],
  touch: ['Touch a spell to take it', 'Touch a spell to take it', 'Touch a key on the wheel, or touch away to leave it', 'Touch a key on the wheel, or touch away to leave it'],
};
const TOUCH_DOES = {
  domain: ['Hold, then touch a domain to choose it. Let go without choosing and nothing happens.', 'Keep your thumb on 4 for the full Unlimited Void; a quick touch gives a split-second Void.', 'Use − and + beside the choices to change its size.'],
  limitless: ['Tap: Blue pulls your target to you. Hold: a point of gravity crushes what it catches; − and + move it.', 'The 2 button: a red shot when tapped, a red blast when held.', 'Red hitting a held Blue makes a Hollow Purple: a huge sphere that erases everything inside it.'],
  cleave: ['Tap: time stops. Drag a line across the screen and let go to cut.', 'Everything the line crosses is cut in two: hills, buildings, and Mahoraga for a while.', 'Hold the 2 button: a barrage of black cuts that pushes your target back.'],
  barrier: ['Hold: a wall of light stands in front of you and turns with your view, for as long as you hold it.', 'It blocks blows, cuts, fire and grabs; only the biggest attacks break it.', 'The 2 button: a sphere of light all around you for ten seconds.'],
  sky: ['Hold and turn your view to grab the air and stretch it; your target is dragged along.', 'Let go to snap it forward. Stretched too far, it shatters and blasts everything near.', 'The 2 button, held then released: Thin Ice Breaker, a punch that breaks the air.'],
  zoltraak: ['Hold: time nearly stops while you draw small circles in the air.', 'Let go: each circle fires a homing beam at what you were looking at.', 'The 2 button: the great Zoltraak, one huge beam that goes through buildings.'],
  time: ['Press: everything stops for eight seconds, and only you can move.', 'Hold to rewind: what was broken is repaired. Press again to let time go.', 'The 2 button: your stand punches; hold it for a rush of blows.'],
  burden: ['Tap: you carry his wheel. Boss damage to Mahoraga goes to you instead, and he adapts to it.', 'Tap again to give the wheel back. It also drops if you are knocked down.', 'Hold the 2 button: Mahoraga stands in front of where you aim and takes every hit meant for you.'],
};
const takeUp = (i) => { if (!spells || i < 0) return; if (account.bossLocked(SPELLS[i]?.key)) { openUnlock(SPELLS[i].key); return; } if (i !== spells.selected) spells.select(i); };
if (book) {
  spellsBar.set(spells.bar);
  book.told('keys', ...BOOK_TOLD.keys);
  { let w = innerWidth, h = innerHeight; fitting.push(() => { if (innerWidth !== w || innerHeight !== h) { w = innerWidth; h = innerHeight; book.resize(); } }); }
  // (a click with the book up is the book's: it takes what is pointed at, and is never a cast)
  addEventListener('mousedown', (e) => {
    if (!book.shown || !begun || paused || deaf || menu?.shown) return;
    const n = binds.slotIndex(`Mouse${e.button}`);
    if (n < 0 && binds.matches('book', `Mouse${e.button}`)) return;
    e.stopPropagation(); e.preventDefault();
    if (n >= 0) takeUp(book.key(n));
    else if (e.button === 0) takeUp(book.take());
    else if (e.button === 2) {
      if (book.asking) book.refuse();
      else if (book.pointed >= 0 || book.wheeled) wheelHeld = true;
      else takeUp(book.drop());
    }
    spells.release();
  }, true);
  addEventListener('mouseup', (e) => { if (e.button === 2) wheelHeld = false; else if (e.button === 0 && book.shown && begun && !paused && !deaf && !binds.matches('book', 'Mouse0') && binds.slotIndex('Mouse0') < 0) takeUp(book.lift()); }, true);
  // (a number key with the book up ties the spell pointed at to that key, or the one its wheel of keys is round)
  addEventListener('keydown', (e) => { if (book.shown && begun && !paused && !deaf && !menu?.shown && !e.repeat) { const n = binds.slotIndex(e.code); if (n >= 0) takeUp(book.key(n)); } });
  const tip = document.getElementById('book-tip');
  if (tip) tip.hidden = Boolean(capture);
}
// (what is thrown, he can see coming)
if (spells) mahoraga?.attach(spells);
// (another mage, who fights them with the same staff: N sends it away and calls it back)
// (the rival's figure: your own, in red)
const rivalFigure = spells && mage ? await createMageFigure({ scene, air, dye: [1.0, 0.1, 0.08, 0.86], light: new THREE.Color(1.0, 0.25, 0.16) }).catch((e) => { console.warn('no red sorcerer:', e?.message ?? e); return null; }) : null;
const rival = spells ? createRival({ figure: rivalFigure, air, world, fx, fire, ruin, scene, camera, walker, spells, cleave, barrier, grid, heard: (what, o) => sound?.cue(what, o) }) : null;
// (a Cleave's cut, whoever's, cuts a Hollow Purple in its way in two: theirs, or the rival's)
cleave?.onCut((sheet) => {
  // (a Cleave of theirs through Mahoraga cuts him in two, and he is put back together; the Shrine's wound him: mahoraga.js)
  // (the Shrine's own Cleaves cut him as the Cleave does, and are learned as the Shrine's)
  // (a domain's Cleaves are many: each takes two fifths of what one of their own does)
  const ofShrine = sheet.by === 'shrine';
  mahoraga?.sunder(sheet, ofShrine ? 'shrine' : 'slash', ofShrine ? 190 : 480);
  lize?.sunder(sheet, ofShrine ? 'shrine' : 'slash', ofShrine ? 190 : 480);
  king?.sunder(sheet, ofShrine ? 'shrine' : 'slash', ofShrine ? 190 : 480);
  briar?.sunder(sheet, ofShrine ? 'shrine' : 'slash', ofShrine ? 190 : 480);
  carmilla?.sunder(sheet, ofShrine ? 'shrine' : 'slash', ofShrine ? 190 : 480);
  purple?.cutBy(sheet); rival?.purple.cutBy(sheet); slashes?.cutBy(sheet); golem?.cutBy(sheet);
  // (a cut through the rival hurts it: one of theirs, that is, not its own, which start where it stands)
  if (rival?.present) {
    const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), v = c.clone().sub(sheet.eye), far = v.length(), off = v.dot(sheet.n);
    const a = Math.atan2(v.dot(sheet.e2), v.dot(sheet.e1)), lo = Math.min(0, sheet.theta) - 0.12, hi = Math.max(0, sheet.theta) + 0.12;
    if (far > 2.5 && far < sheet.reach + 1 && Math.abs(off) < 1.2 && a >= lo && a <= hi) rival.warded(ofShrine ? 8 : 20, 'cut', 0.3);
  }
});
// (their Zoltraak's beams stop on the rival's ward, the great one breaks it, and the rival's own ward flares as they pass it)
// the flying slashes: theirs strike the rival, the rival's strike them, and two that meet clash
// Whom the spells strike: Mahoraga, while he is out and against them, and otherwise the rival. Each spell is given
// its own: it is the rival in every way it was, but while Mahoraga is out what it does lands on him, as its own kind of
// harm (what he is shown, and learns: adaptation.js), and ten times as hard, for he can take fifty-two times as much.
// (and Lize the same way, while she is out and he is not)
// (the one chosen on the way in: called for them, his words said through, as soon as the game is begun; and when he is
// gone again, however it went, they are asked what next: `fightOver`, set where the menu is made)
const foe = { who: MODE === 'boss' ? ({ mahoraga: mahoraga?.wild, lize, king, briar, carmilla })[BOSS] ?? null : null, call: true, met: false, wait: 0, mine: false, took: 0, lost: 0, lifeWas: -1, hits0: -1, ally: false, started: false, two: false, minLife: 1, maxLife: 0, phaseTimer: 0 };
// (how well each of the five was brought down, kept on Patch: boards.js. `won`: the fight just won, for the page that
// asks what next; `boardDrawn`: that page drawn again when a board has answered, set where the menu is made)
const boards = createBoards();
let won = null, boardDrawn = null;
let fightOver = null;
let openUnlock = () => {};
// (While he is being called for them, the calling is not theirs to break: another spell taken in hand leaves a
// calling unsaid, and so does his own spell in hand with its button not held, and whoever plays does both in the
// first seconds of a fight. Then he never came; and Mahoraga, whose words left unsaid die away for a second before he
// is as he was, was taken for come and gone, and they were asked what next, over and over. So until he has come,
// only the calling made here reaches him.)
if (foe.who) {
  const F = foe.who, hold0 = F.hold.bind(F), cancel0 = F.cancel?.bind(F);
  F.hold = (...a) => { if (!foe.call || foe.mine) hold0(...a); };
  F.cancel = () => { if (!foe.call) cancel0?.(); };
}
for (const [k, B] of [['lize', lize], ['king', king], ['briar', briar], ['carmilla', carmilla]]) {
  if (B && !(MODE === 'boss' && BOSS === k)) {
    const h0 = B.hold.bind(B);
    B.hold = (down, ...rest) => {
      if (account.bossLocked(k)) {
        if (down && begun && !paused && !menu?.shown) openUnlock(k);
        return;
      }
      return h0(down, ...rest);
    };
  }
}
function foeFrame(dt, slowed) {
  const F = foe.who; if (!F || !begun) return;
  const ph = F.phase;
  // (called until he is on his way: `summon`, or already there; words left unsaid, or dying away, are said again)
  if (foe.call) { if (ph === 'idle' || ph === 'ritual' || ph === 'fizzle') { foe.mine = true; F.hold(true, slowed, dt, walker.feet, walker.yaw); foe.mine = false; } else { foe.call = false; foe.met = true; } }
  else if (foe.met && ph === 'idle') {
    if (foe.started && foe.took > 0) {
      foe.started = false;
      telemetry.fightEnd({ boss: BOSS, outcome: 'death', time: foe.took, hpDealtPct: Math.round((1 - foe.minLife) * 100), phase2: foe.two, ally: foe.ally });
    }
    foe.met = false; foe.wait = 2.2;
  }
  if (foe.wait > 0) { foe.wait -= dt; if (foe.wait <= 0) fightOver?.(); }
  // (what the fight costs, from its first instant to the fall of the one fought: how long it takes, in the time
  // whoever plays lives through; how much of their life they lose, in whole bars of it (it is three times as long
  // against some, and comes back out of harm's way: each loss is counted as the part of the bar it was); how many
  // blows reach them; and whether Mahoraga was ever at their side. Scored at the fall (boards.js), kept if it is
  // their best, and their best posted to that one's board)
  if (ph === 'fight') {
    if (!foe.started) {
      foe.started = true;
      foe.two = false;
      foe.minLife = 1;
      foe.maxLife = F.debug?.life || 0;
      foe.phaseTimer = 0;
      telemetry.fightStart(BOSS, Boolean(BOSS !== 'mahoraga' && mahoraga?.ally?.phase === 'ally'));
    }
    foe.phaseTimer += dt;
    if (foe.phaseTimer >= 1) {
      foe.phaseTimer = 0;
      const lr = BOSS === 'mahoraga' ? (F.life ?? 1) : (foe.maxLife > 0 && typeof F.debug?.life === 'number' ? F.debug.life / foe.maxLife : foe.minLife);
      if (lr < foe.minLife) foe.minLife = Math.max(0, Math.min(1, lr));
      if (!foe.two && (F.debug?.two || (BOSS === 'mahoraga' && (F.life ?? 1) <= 0.6))) {
        foe.two = true;
        telemetry.fightPhase2(BOSS);
      }
    }
    foe.took += dt;
    const k = player.life / player.most;
    if (foe.lifeWas >= 0 && k < foe.lifeWas) foe.lost += foe.lifeWas - k;
    foe.lifeWas = k;
    if (foe.hits0 < 0) foe.hits0 = player.hits;
    if (BOSS !== 'mahoraga' && mahoraga?.ally?.phase === 'ally') foe.ally = true;
    if (player.felled && foe.started && foe.took > 0) {
      foe.started = false;
      telemetry.fightEnd({ boss: BOSS, outcome: 'death', time: foe.took, hpDealtPct: Math.round((1 - foe.minLife) * 100), phase2: foe.two, ally: foe.ally });
    }
  } else if (ph === 'fall') {
    if (foe.took > 0) {
      if (foe.started) {
        foe.started = false;
        telemetry.fightEnd({ boss: BOSS, outcome: 'win', time: foe.took, hpDealtPct: 100, phase2: foe.two, ally: foe.ally });
      }
      const run = { time: foe.took, lost: foe.lost, hits: foe.hits0 < 0 ? 0 : player.hits - foe.hits0, ally: foe.ally };
      foe.took = 0;
      won = { ...boards.tell(BOSS, run), better: false, state: 'posting' };
      boards.won(BOSS, run, () => boardDrawn?.()).then((r) => { won = r; boardDrawn?.(); account.saveProgress(); });
      if (BOSS === 'mahoraga') account.saveProgress();
    }
  } else { if (ph !== 'depart') foe.started = false; foe.took = 0; foe.lost = 0; foe.lifeWas = -1; foe.hits0 = -1; foe.ally = false; }
}
const bossOf = () => (mahoraga?.entity?.alive ? mahoraga : lize?.entity?.alive ? lize : king?.entity?.alive ? king : briar?.entity?.alive ? briar : carmilla?.entity?.alive ? carmilla : null);
const mhOut = () => Boolean(bossOf());
/** His middle, in the world (between his hips and his chest). */
const mhMid = (out = new THREE.Vector3()) => { const b = bossOf(), m = b.marks(); return m.length > 1 ? out.copy(m[0]).lerp(m[1], 0.5) : out.copy(b.at); };
// (When the rival has called one of them to its side, both are out: what is cast then strikes whichever of the two is
// nearer the middle of the view. Else: the one of the four that is out, and otherwise the rival.)
const aimF = new THREE.Vector3(), aimP = new THREE.Vector3();
const aimOff = (q) => 1 - q.sub(camera.position).normalize().dot(aimF);
const bossHit = () => {
  if (!mhOut()) return false;
  if (!rival?.present || rival.dummy || !life?.harm || life.isDown('rival')) return true;
  // (the eye held on one of them: that one)
  if (lockon?.target) return lockon.target !== rivalMark;
  camera.getWorldDirection(aimF);
  return aimOff(mhMid(aimP)) <= aimOff(aimP.set(rival.feet.x, rival.feet.y + 1.1, rival.feet.z));
};
// The rival calls Mahoraga to its side: once in a fight, when it has lost near half its life. His words are said where
// it stands, and he comes up before it; he is against whoever plays, as the wild one is, and it is not his to strike.
// When the rival is brought down he goes with it.
const rivalCall = { on: false, done: false };
// The fight against the rival is fought once, as one of the five's is (asked for: "fais en sorte que le rival marche
// comme les boss, donc pas de respawn permanent et tout"). It was: each of the two, brought down, stood again whole
// a few seconds after, for ever. Now it is over when one of the two is brought down: the rival falls and does not
// come back (life.js `lasting`), and the win is scored and posted to its board as a win over one of the five is
// (boards.js: the time, the life lost of the one bar they have against it, the blows, their own Mahoraga at their
// side); or they fall, the rival leaves with whoever it called, and they stand again where they began. Then they
// are asked what next (`fightOver`): again, which makes both whole and puts each at its own end; or stay; or leave.
// And each of the two has ten times the life there ("et multiplie par 10 les barres de vies", "contre le rival
// seulement", "la mienne et celle du rival touche pas à celle de mahoraga"): a thousand each, `RIVAL_LIFE`; the one
// it calls has what he has everywhere.
const RIVAL_LIFE = 1000;
const versus = { over: false, took: 0, lost: 0, hpWas: -1, hits: 0, ally: false, wait: 0, started: false };
function versusFrame(dt) {
  if (MODE !== 'rival' || !life?.harm || !rival || !begun) return;
  if (versus.wait > 0) { versus.wait -= dt; if (versus.wait <= 0) fightOver?.(); }
  if (versus.over || !rival.present) return;
  if (!versus.started) {
    versus.started = true;
    telemetry.fightStart('rival', Boolean(mahoraga?.ally?.phase === 'ally'));
  }
  versus.took += dt;
  const hp = life.hp('you');
  if (versus.hpWas >= 0 && hp < versus.hpWas) { versus.lost += (versus.hpWas - hp) / life.most; versus.hits++; }
  versus.hpWas = hp;
  if (mahoraga?.ally?.phase === 'ally') versus.ally = true;
}
function versusDown(who) {
  if (versus.over) return;
  versus.over = true;
  if (versus.started) {
    versus.started = false;
    const rHp = Math.max(0, life.hp('rival') || 0);
    const hpPct = who === 'rival' ? 100 : Math.round((1 - Math.min(1, rHp / (life.most || RIVAL_LIFE))) * 100);
    telemetry.fightEnd({ boss: 'rival', outcome: who === 'rival' ? 'win' : 'death', time: versus.took, hpDealtPct: hpPct, phase2: rivalCall.on || rivalCall.done, ally: versus.ally });
  }
  if (who === 'rival') {
    const run = { time: versus.took, lost: versus.lost + (versus.hpWas < 0 ? 0 : Math.max(0, versus.hpWas - life.hp('you')) / life.most), hits: versus.hits, ally: versus.ally };
    won = { ...boards.tell('rival', run), better: false, state: 'posting' };
    boards.won('rival', run, () => boardDrawn?.()).then((r) => { won = r; boardDrawn?.(); account.saveProgress(); });
    versus.wait = 2.2;
  } else {
    // (they are down: it leaves, and whoever it called goes with it; what next is asked once they stand again)
    won = null;
    const W = mahoraga?.wild;
    if (W && (rivalCall.on || rivalCall.done) && W.phase !== 'idle') W.clear();
    rivalCall.on = false; rivalCall.done = true;
  }
  if (rival.present) rival.toggle();
}
function versusAgain() {
  life.reset();
  const s = world.start; walker.place(s.x, s.z, s.yaw); walker.vel.set(0, 0, 0);
  if (!rival.present) rival.toggle();
  rival.rest(2);
  rivalCall.on = false; rivalCall.done = false;
  Object.assign(versus, { over: false, took: 0, lost: 0, hpWas: -1, hits: 0, ally: false, wait: 0, started: false });
}
function rivalAlly(dt, slowed) {
  const W = mahoraga?.wild;
  if (!W || !rival || !life?.harm || MODE !== 'rival') return;
  if (!rivalCall.done && !rivalCall.on && rival.present && !life.isDown('rival') && !life.isDown('you') && life.hp('rival') < 0.55 * life.most && W.phase === 'idle' && !bossOf()) rivalCall.on = true;
  if (rivalCall.on) { const ph = W.phase; if (ph === 'idle' || ph === 'ritual' || ph === 'fizzle') W.hold(true, slowed, dt, rival.feet, rival.yaw); else { rivalCall.on = false; rivalCall.done = true; } }
  // (and while he is out, it stands back and lets him do the work)
  rival.passive = W.phase !== 'idle' && W.phase !== 'ritual' && W.phase !== 'fizzle' && Boolean(mahoraga.entity?.alive);
  if (life.isDown('rival') && (rivalCall.done || rivalCall.on)) { if (W.phase !== 'idle') W.clear(); rivalCall.on = false; rivalCall.done = false; }
}
function foeFor(kind, hard = 10, { kinds = null, pull = 0.7 } = {}) {
  const feet = new THREE.Vector3();
  // (`kinds`: a spell of several uses says each harm by its own name, by the key it is dealt under, so that one who
  // adapts learns each apart; `phen`: the key the knock that follows is under; `pull`: how much a pull wears, a second, by its strength)
  const of = (key) => kinds?.[key] ?? kind; let phen = null;
  const own = {
    get phen() { return phen; }, set phen(v) { phen = v; },
    get present() { return mhOut() || Boolean(rival?.present); },
    // (where the rival's feet would be, were his chest at his middle: the spells aim at the chest)
    get feet() { if (!bossHit()) return rival?.feet; mhMid(feet).y -= 1.1; return feet; },
    knock(v, ...a) {
      if (!bossHit()) return rival?.knock(v, ...a);
      const l = Math.hypot(v.x, v.z);
      bossOf().harm(of(phen), 0, null, l > 0.01 ? new THREE.Vector3(v.x / l, 0, v.z / l) : null, l * 0.55, v.y > 6 && l > 0.01 ? v.y * 0.45 : 0);
    },
    pull(v, dt) { if (!bossHit()) return rival?.pull(v, dt); const l = v.length(); if (l > 0.01 && dt > 0) bossOf().harm('blue', l * dt * pull, null, v.clone().divideScalar(l), l * dt * 1.2); },
    warded(n, key, gap) {
      if (!bossHit()) return rival?.warded(n, key, gap);
      const c = mhMid(), much = n * hard;
      bossOf().harm(of(key), much, c);
      if (much >= 400) impact.hit(c, 0.08);
    },
    // (he is not held in a strand, nor folded into the sky: too great)
    hold(...a) { if (!bossHit()) return rival?.hold?.(...a); },
    fold(...a) { if (!bossHit()) return rival?.fold?.(...a); },
  };
  return new Proxy(own, { get(t, k) { if (k in t) return Reflect.get(t, k); const v = rival?.[k]; return typeof v === 'function' ? v.bind(rival) : v; } });
}
// The staff's first spells (fire, frost, wind, growth, the explosion, the singularity, the tornado: the spells of the
// game this one was made from) and whoever is against them. They are spells of the place: they burn it, freeze it,
// tear it up. What they do to the one fought is said here, each as its own kind of harm, on the scale of the rest (a
// bolt of fire is to the rival what a flying cut is; to one of the four, ten times that). Mahoraga sees the explosion,
// the singularity, the tornado and fire underfoot for himself (mahoraga.js `watchSpells`), and the rival wards its own
// bolts and the explosion (rival.js): those are not said twice.
const old = { boomWas: 'idle', holeWas: 'idle', landedWas: false, sunWas: false, doomWas: 'idle', lift: 0, beat: 0, twist: 0, mid: new THREE.Vector3(), way: new THREE.Vector3() };
function oldSpells(dt) {
  if (!spells || !(dt > 0)) return;
  const { blast, hole, twister } = spells, c = spells.cast;
  const boom = blast.phase === 'boom' && old.boomWas !== 'boom', burst = hole.phase === 'burst' && old.holeWas !== 'burst';
  old.boomWas = blast.phase; old.holeWas = hole.phase;
  const landed = (blueMoon?.landed ?? -1) >= 0, fell = landed && !old.landedWas; old.landedWas = landed;
  const sunDown = (zenith?.landed ?? -1) >= 0, sunStruck = sunDown && !old.sunWas; old.sunWas = sunDown;
  const doomShut = doom?.phase === 'shut' && old.doomWas === 'open'; old.doomWas = doom?.phase ?? 'idle';
  const B = bossOf(), E = B?.entity ?? null, R = !B && rival?.present ? rival : null;
  if (!E && !R) return;
  const feet = E ? E.pos : R.feet, tall = E ? E.height : 1.8, wide = E ? E.radius : 0.4, sees = B === mahoraga;
  const mid = old.mid.set(feet.x, feet.y + tall * 0.5, feet.z);
  const near = (q) => (E ? reachOf(E, q) : Math.hypot(q.x - mid.x, q.y - mid.y, q.z - mid.z) - 0.9);
  const from = (q) => old.way.set(feet.x - q.x, 0, feet.z - q.z).normalize().clone();
  // (what is done a little at a time is said to the rival twice a second, as blows are)
  old.beat += dt; const beat = old.beat >= 0.5; if (beat) old.beat = 0;
  // a bolt of fire: it bursts on them
  if (E) for (const b of spells.bolts) {
    if (b.life > 90 || near(b.p) > 0.45 + 0.35 * b.big) continue;
    B.harm('fire', 90 + 150 * b.big, b.p.clone(), old.way.copy(b.v).setY(0).normalize().clone(), 3 + 6 * b.big);
    impact.hit(b.p, 0.03 + 0.04 * b.big); b.life = 99;
  }
  // a gust: it throws them back, once
  for (const g of spells.gusts) {
    const ax = feet.x - g.x, az = feet.z - g.z;
    if (g.hit.has(old) || Math.abs(ax * g.dz - az * g.dx) > g.wide + wide || Math.abs(ax * g.dx + az * g.dz) > 2.5 + wide) continue;
    g.hit.add(old);
    const way = new THREE.Vector3(g.dx, 0, g.dz);
    if (E) B.harm('wind', 14 * g.wide, null, way, 17, 3); else { R.warded?.(5 + g.wide, 'gust', 0.4); R.knock(way.multiplyScalar(15).setY(4)); }
  }
  // frost poured over them, and growth: for as long as they stand in it
  if (c.pour && c.target && Math.hypot(feet.x - c.target.x, feet.z - c.target.z) - wide < c.spread && Math.abs(feet.y - c.target.y) < 7) {
    const kind = c.pour === 'frost' ? 'cold' : 'growth', much = c.pour === 'frost' ? 85 : 45;
    if (E) B.harm(kind, much * dt, null); else if (beat) R.warded?.(much * 0.05, c.pour, 0);
  }
  // what Blue's bead had gathered, come down: it lands on them, and one of the four is pressed flat under it (Mahoraga
  // as flat as paper the first time, and less each time he learns it: mahoraga.js `flatten`)
  if (fell) {
    const G = blueMoon.ground, reach = blueMoon.radius * 1.4 + 7, d = Math.hypot(feet.x - G.x, feet.z - G.z) - wide;
    if (d < reach) { const k = 1 - Math.max(0, d) / reach; if (E) { B.harm('blue', 420 * k, G.clone(), from(G), 9 * k, 0, Math.min(1, k * 1.6)); impact.hit(mid, 0.12); } else { R.warded?.(27 * k, 'blue', 0); R.knock(from(G).multiplyScalar(14).setY(6)); } }
  }
  // Zenith's sun come down: all it burns is in its circle, and whoever stands in that is burnt, thrown, and pressed
  // flat under it (Mahoraga: as annihilation, which is what a sun landing on him is)
  if (sunStruck) {
    const G = zenith.ground, reach = zenith.reach * 1.15 + 4, d = Math.hypot(feet.x - G.x, feet.z - G.z) - wide;
    if (d < reach) { const k = 1 - Math.max(0, d) / reach, big = Math.min(1, zenith.might / 9); if (E) { B.harm('nova', (500 + 1300 * big) * k, G.clone(), from(G), 22 * k, 8 * k, Math.min(1, k * 1.5)); impact.hit(mid, 0.14); } else { R.warded?.((30 + 60 * big) * k, 'zenith', 0); R.knock(from(G).multiplyScalar(20).setY(9)); } }
  }
  // Doom: for as long as it is open over them it draws them up toward it and grinds them (Mahoraga: a thread of him
  // going up into it, as into a singularity; the rival is taken off its feet); and as it shuts they are thrown
  if (doom?.phase === 'open') {
    const G = doom.ground, d = Math.hypot(feet.x - G.x, feet.z - G.z) - wide;
    if (d < doom.reach) {
      const k = (1 - Math.max(0, d) / doom.reach) * doom.grip, up = old.way.set(doom.centre.x - feet.x, doom.centre.y - feet.y, doom.centre.z - feet.z).normalize().clone();
      if (E) { B.harm('doom', (70 + 110 * doom.grown) * k * dt, null, new THREE.Vector3(up.x, 0, up.z).normalize(), 10 * k * dt); B.drawn?.(doom.centre, Math.min(1, k * 1.5), 'doom', doom.radius * 1.5 + 1); }
      else { R.pull(up.multiplyScalar(16 * k), dt); if (beat) R.warded?.(5 * k, 'doom', 0); old.lift += dt * k; if (old.lift > 1.1) { old.lift = 0; R.knock(new THREE.Vector3(0, 9, 0)); } }
    }
  }
  if (doomShut) {
    const G = doom.ground, reach = doom.reach * 1.15, d = Math.hypot(feet.x - G.x, feet.z - G.z) - wide;
    if (d < reach) { const k = 1 - Math.max(0, d) / reach; if (E) { B.harm('doom', (350 + 800 * doom.grown) * k, doom.centre.clone(), from(G), 15 * k, 5 * k); impact.hit(mid, 0.12); } else { R.warded?.((20 + 40 * doom.grown) * k, 'doom', 0); R.knock(from(G).multiplyScalar(14).setY(8)); } }
  }
  // the explosion going off
  if (boom && E && !sees) {
    const d = reachOf(E, blast.centre);
    if (d < 18) { const k = 1 - Math.max(0, d) / 18; B.harm('blast', 560 * k, blast.centre.clone(), from(blast.centre), 20 * k, 7 * k); B.harm('fire', 120 * k, null); impact.hit(mid, 0.1); }
  }
  // the singularity: it draws them in and grinds them while it is open, and throws them as it shuts
  if (hole.phase === 'open' && !sees) {
    const d = near(hole.centre), reach = Math.max(hole.reach + 4, 26);
    if (d < reach) {
      const k = 1 - Math.max(0, d) / reach, to = from(hole.centre).negate();
      if (E) B.harm('gravity', 55 * k * dt, null, to, 30 * k * dt); else { R.pull(to.multiplyScalar(26 * k), dt); if (beat) R.warded?.(4 * k, 'hole', 0); }
    }
  }
  if (burst && !sees) {
    const d = near(hole.centre);
    if (d < 22) { const k = 1 - Math.max(0, d) / 22; if (E) { B.harm('gravity', 300 * k, hole.centre.clone(), from(hole.centre), 18, 6); impact.hit(mid, 0.08); } else { R.warded?.(28 * k, 'hole', 0); R.knock(from(hole.centre).multiplyScalar(17).setY(7)); } }
  }
  // the tornado: it tears at them and drives them round, and now and again takes the rival off its feet
  if (twister.down && !sees) {
    const d = Math.hypot(twister.base.x - feet.x, twister.base.z - feet.z);
    if (d < 11) {
      const k = 1 - d / 11, round = new THREE.Vector3(-(twister.base.z - feet.z), 0, twister.base.x - feet.x).normalize();
      if (E) { B.harm('wind', 50 * k * dt, null, round, 22 * k * dt); if (twister.fire > 0.3) B.harm('fire', 40 * k * dt, null); }
      else {
        R.pull(round.clone().multiplyScalar(14 * k).add(from(twister.base).multiplyScalar(-6 * k)), dt);
        if (beat) R.warded?.(4 * k, 'twister', 0);
        old.twist += dt * k; if (old.twist > 1.3) { old.twist = 0; R.knock(round.multiplyScalar(9).setY(10)); }
      }
    }
  }
}
// The frames of an impact. Whatever lands says so for an instant (its `ink`); what is drawn for it is a run of drawings
// in ink (page.js `inkFrame` names them), as a film of drawings has its impact frames, and moving all through as the
// world-cutting slash's does: about thirty pictures in half a second, no two alike, the game going on under them at
// its own pace. They are a film's own, and in its order: the ground the blow takes lit in its colour; the sheet all
// but bare, with the blow's one figure on it in black, a mane of claws thrown the way it went; the same turned about,
// the world drawn out toward the place; a grey one with a cross through it; a black ball with a star in it; and the
// game back under a burst of the colour (« regarde ça aussi, pour les impacts frames », 2026-12-06). Each moves for as
// long as it is up and the next comes in over it from where the blow landed; the ink ones are up a tenth of a
// second or so each, and what is left of the run's while is the way back. All of it is gradual: half a second for a
// small blow to seven tenths and more for a great one, each drawing in over the last slowly, and the figure's claws
// coming out of its blot one by one over the whole run (« fais en sorte que ce soit plus progressif, l'extension
// individuelle des branches rouges/colorées, rend plus progressif l'impact frame en général, quitte à ce que ce
// soit plus long, genre 0.5 secondes en tout, 0.7 secondes », 2026-12-06). Which figure, and whether paper or its
// turning about comes first, by chance each time; how many drawings, and how great the figure, by how great the
// blow. Whoever fights is in them, filled in: ink on the sheet, light on the dark (« j'aimerais que les impact
// frames en encre montre le joueur et le boss en question, rempli d'encre », 2026-12-06; page.js `inkWho`). Not
// every blow has them: one in five of whoever plays' own, by chance, so that they stay a thing seen now and again;
// two in five of the four's and the rival's (« rends les moins fréquentes pour les boss aussi », 2026-12-06: they
// had every one); the great spells' always; and none at all while a Shrine stands, his walk through it included
// (there is enough over the view in a Shrine). The Cleave has them too, and its figure is the cut itself: one stroke
// of a brush along its line (« pour le cleave par exemple, je veux bien que la ligne soit en encre aussi »,
// 2026-12-06; it had none: its own instant is not drawn for a cut in the Shrine's colours, and its cuts all are).
const INK_N = { tiny: 2, small: 3, mid: 5, big: 6, huge: 8 }, INK_RANK = { tiny: 0, small: 1, mid: 2, big: 3, huge: 4 }, INK_LASTS = { tiny: 0.5, small: 0.55, mid: 0.6, big: 0.7, huge: 0.8 }, INK_ODDS = 0.2, INK_ODDS_FOE = 0.4;
/** How great a blow's figure is, in heights of the view; how long each kind of drawing is up beside the others (by its number); and the longest any of the ink ones is (s): what a run has over goes to its way back. */
const INK_SIZE = { tiny: 0.09, small: 0.12, mid: 0.155, big: 0.2, huge: 0.27 }, INK_WEIGHS = [0, 1.3, 1, 0.65, 0.7, 1.5, 1.8], INK_MOST = [0, 0.14, 0.14, 0.08, 0.08, 0.17, 9];
const inkRun = { list: null, Hs: [], figs: [], total: 0, t: 0, H: 0.1, X: 0.04, seed: 1, run: 1, rank: -1, was: null, skip: false, at: new THREE.Vector3(), has: false, col: [1, 0.1, 0.05], col2: [1, 0.1, 0.4], uv: [0.5, 0.5], dir: null, duv: [0, 0], wide: 0.3, size: 0.13, from: new THREE.Vector3(), hasFrom: false, back: 2.2, by: null, line: 0, dirOn: null };
/** The way a blow went, for its drawings: said by whoever struck; or from whoever plays to where it landed, if that is
 * off from them (their own blow, gone out); or, landed on them, from whoever is against them. None: what bursts every way. */
function inkWay(by, at) {
  if (by === 'blast' || by === 'blue' || by === 'time') return null;
  const f = walker.feet, d = new THREE.Vector3();
  // (Red and Blue: along the way the blow went, if it went one way)
  if (by === 'gojo') return gojo?.ink && gojo.way ? d.copy(gojo.way) : null;
  if (by === 'mahoraga') { const m = mahoraga?.entity?.pos; return m ? d.set(f.x - m.x, f.y + 1 - (m.y + 3.4), f.z - m.z).normalize() : null; }
  if (by !== 'impact') return null;
  if (impact.dir) return d.copy(impact.dir);
  d.set(at.x - f.x, at.y - (f.y + 1), at.z - f.z); if (d.length() > 1.6) return d.normalize();
  const from = rival?.feet ?? (mahoraga?.entity?.alive ? mahoraga.entity.pos : null); if (!from) return null;
  d.set(at.x - from.x, at.y - (from.y + 1.2), at.z - from.z); return d.lengthSq() > 0.04 ? d.normalize() : null;
}
const inkCol = new THREE.Color(), inkHsl = { h: 0, s: 0, l: 0 };
/** A run of n drawings (page.js `inkFrame` names them): for five and more, the ground the blow takes, lit (5), first;
 * then paper (1) and the same turned about (2) by turns, begun on either; at the end of a long one a grey one (3)
 * and the ball (4); and last the game coming back (6). None twice running. As few as a film has: three in ink and
 * the grey one for a great blow, two pairs for the greatest. */
function inkList(n) {
  const out = n >= 5 ? [5] : [], m = n - out.length - 1; let k = Math.random() < 0.7 ? 1 : 2;
  for (let i = 0; i < m; i++) { out.push(k); k = 3 - k; }
  if (m >= 3) out[out.length - 1] = 4;
  if (m >= 4) out[out.length - 2] = 3;
  out.push(6); return out;
}
/** A colour's second, for the claws in the ground it lights: the same drawn toward a hot rose, and deeper (a blue's is a violet, a gold's a red). */
function inkSecond(c) {
  inkCol.setRGB(Math.min(1, c[0]), Math.min(1, c[1]), Math.min(1, c[2])).getHSL(inkHsl);
  let dh = 0.92 - inkHsl.h; if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
  inkCol.setHSL((inkHsl.h + dh * 0.6 + 1) % 1, Math.min(1, inkHsl.s * 1.1 + 0.1), Math.min(0.55, inkHsl.l * 0.95));
  return [inkCol.r, inkCol.g, inkCol.b];
}
function inkFrames(by, sign, realDt) {
  const R = inkRun;
  // (in a Shrine, and all through his walk in one: none. There is enough over the view.)
  if (domain?.phase === 'live' || domain?.phase === 'finale' || (mahoraga?.marching ?? 0) > 0.02) { by = null; R.list = null; R.rank = -1; }
  if (!by) R.skip = false;
  if (by && by !== R.was) {
    const long = impact.long ?? 0.07, boss = by === 'mahoraga' || (by === 'impact' && impact.sure), always = boss || by === 'blast' || by === 'blue' || by === 'time' || by === 'cleave';
    const tier = by === 'blast' ? 'huge' : by === 'blue' || by === 'cleave' ? 'big' : by === 'time' ? 'small' : by === 'mahoraga' ? ((mahoraga?.marching ?? 0) > 0.05 ? 'small' : 'mid') : by === 'impact' ? (long < 0.05 ? 'tiny' : long < 0.09 ? 'small' : long < 0.13 ? 'mid' : 'big') : 'mid';
    if (by === 'domain' || (!impact.certain && (boss ? Math.random() > INK_ODDS_FOE : !always && Math.random() > INK_ODDS))) R.skip = true;
    else if (!R.list || INK_RANK[tier] >= R.rank) {
      const n = INK_N[tier];
      R.list = by === 'cleave' ? [5, 1, 2, 1, 6] : inkList(n); R.by = by; R.line = 0; R.t = 0; R.rank = INK_RANK[tier]; R.seed = 1 + Math.random() * 90; R.run = 1 + Math.random() * 90; R.skip = false;
      // (how long each is up: by its kind, an ink one never longer than a film holds one, the way back having what is over;
      // and which figure each draws: a new one for every pair of paper and its turning about)
      { const L = R.list, Hs = R.Hs, figs = R.figs; Hs.length = figs.length = L.length; let sum = 0, over = 0, least = 9, pairs = 0;
        for (const k of L) sum += INK_WEIGHS[k];
        for (let i = 0; i < L.length; i++) { const k = L[i], h = (INK_LASTS[tier] * INK_WEIGHS[k]) / sum; Hs[i] = Math.min(h, INK_MOST[k]); over += h - Hs[i]; if (k === 1 || k === 2) pairs++; figs[i] = R.run + 11.3 * Math.floor(Math.max(0, pairs - 1) / 2); }
        Hs[L.length - 1] += over; for (const h of Hs) least = Math.min(least, h);
        R.total = INK_LASTS[tier]; R.X = Math.min(0.45 * least, 0.09); }
      // (where it landed, and in what colour)
      R.has = true; R.dir = null;
      if (by === 'impact') R.at.copy(impact.struck); else if (by === 'blast') R.at.copy(blast.centre); else if (by === 'blue' && blueMoon) R.at.copy(blueMoon.shockAt ?? blueMoon.centre); else if (by === 'mahoraga' && mahoraga?.entity?.alive) { R.at.copy(mahoraga.entity.pos); R.at.y += 3.4; } else if (by === 'gojo' && gojo?.ink) R.at.copy(gojo.struck); else R.has = false;
      if (R.has) R.dir = inkWay(by, R.at);
      if (by === 'cleave') { R.at.copy(cleave.post.C); R.has = true; R.dir = null; }
      // (how far its lines open out: by how much ground it took, if that was said; else by how great it was)
      R.wide = by === 'mahoraga' ? 0.55 : by === 'impact' && impact.wide != null ? impact.wide : { tiny: 0.25, small: 0.35, mid: 0.5, big: 0.65, huge: 0.8 }[tier];
      const c = by === 'cleave' ? [1, 0.12, 0.07] : by === 'blast' ? [1, 0.36, 0.05] : by === 'mahoraga' ? [1, 0.78, 0.25] : by === 'blue' ? [0.22, 0.48, 1] : by === 'time' ? [1, 0.8, 0.35] : null;
      // (a blow of the rival's is in the rival's red, not in the colour of what whoever plays has in hand)
      if (c) R.col = c; else if (by === 'impact' && impact.sure && rival?.present && !rival.dummy) R.col = [1, 0.14, 0.08]; else { inkCol.set(SPELLS[spells?.selected ?? 0]?.colour ?? '#ff2a14'); R.col = [inkCol.r * 1.2, inkCol.g * 1.2, inkCol.b * 1.2]; }
      R.col2 = inkSecond(R.col);
      // (from where it came, if that is known and agrees with the way it went: the ground it lights begins there and
      // not out of nowhere. « d'où vient cette direction, faut pas qu'il y ai des directions incoherentes », 2026-12-06)
      R.hasFrom = false; R.dirOn = null;
      if (R.has && R.dir) {
        const f = walker.feet, far = Math.hypot(R.at.x - f.x, R.at.z - f.z) > 1.6, o = by === 'mahoraga' ? mahoraga?.entity?.pos : far ? f : rival?.present ? rival.feet : mahoraga?.entity?.alive ? mahoraga.entity.pos : null;
        if (o) { R.from.set(o.x, o.y + (by === 'mahoraga' ? 3.4 : 1.1), o.z); const dx = R.at.x - R.from.x, dy = R.at.y - R.from.y, dz = R.at.z - R.from.z, dl = Math.hypot(dx, dy, dz); R.hasFrom = dl > 0.5 && (dx * R.dir.x + dy * R.dir.y + dz * R.dir.z) / dl > 0.5; }
      }
      // (its figure: by how great the blow; and greater for one that lands near the eye, lesser far off)
      R.size = INK_SIZE[tier] * (R.has ? Math.min(1.5, Math.max(0.75, Math.sqrt(10 / Math.max(camera.position.distanceTo(R.at), 1)))) : 1);
    }
  }
  R.was = by;
  if (R.list) { R.t += realDt; if (R.t >= R.X + R.total) { R.list = null; R.rank = -1; } }
  if (R.has && (R.list || by)) { const v = R.at.clone().project(camera); R.uv = v.z < 1 && Math.abs(v.x) < 1.6 && Math.abs(v.y) < 1.6 ? [v.x * 0.5 + 0.5, v.y * 0.5 + 0.5] : [0.5, 0.5];
    // (the way it went, as it lies on the view; one that went all but straight into the view or out of it has none
    // there, and bursts: settled as the run begins and kept for the whole of it, so that it does not come and go)
    R.duv = [0, 0]; if (R.dir && v.z < 1) { const w = R.at.clone().add(R.dir).project(camera), dx = (w.x - v.x) * camera.aspect, dy = w.y - v.y, dl = Math.hypot(dx, dy); if (R.dirOn === null) R.dirOn = w.z < 1 && dl > 0.3 / (Math.max(camera.position.distanceTo(R.at), 1) * Math.tan((camera.fov * Math.PI) / 360)); if (R.dirOn && w.z < 1 && dl > 1e-3) R.duv = [dx / dl, dy / dl]; }
    R.back = 2.2; if (R.hasFrom && v.z < 1) { const o = R.from.clone().project(camera); R.back = o.z < 1 ? Math.min(12, Math.max(0.8, (Math.hypot((o.x - v.x) * camera.aspect, o.y - v.y) * 0.5) / R.size)) : 12; }
  } else if (!R.has) { R.uv = [0.5, 0.5]; R.duv = [0, 0]; }
  // (a cut: its place is the middle of its line as that lies on the view, its way the line's own, its figure as long as the line)
  if (R.list && R.by === 'cleave' && cleave) { const a = cleave.post.a, b = cleave.post.b, dx = (b.x - a.x) * camera.aspect, dy = b.y - a.y, dl = Math.hypot(dx, dy); if (dl > 0.02) { R.uv = [(a.x + b.x) / 2, (a.y + b.y) / 2]; R.duv = [dx / dl, dy / dl]; R.line = (dl * 0.56) / R.size; } }
  if (R.list) {
    // (how far the figure has grown: from nothing as the run begins to the whole of it two thirds of the way through)
    const { X, list, Hs, figs } = R, grown = Math.min(1, R.t / (0.66 * R.total));
    // (the first comes in over the game; then each is up its while, the next coming in over the last of it; the last is the game's own picture by its end)
    if (R.t < X) post.inkFrame(0, list[0], R.t / X, 0, R.t / (Hs[0] + X), R.seed - 7.31, grown, R.uv[0], R.uv[1], R.col, R.duv[0], R.duv[1], R.wide, R.size, figs[0], figs[0], R.col2, R.back, R.line);
    else {
      let i = 0, at = R.t - X; while (i < list.length - 1 && at >= Hs[i]) { at -= Hs[i]; i++; }
      const H = Hs[i], more = i + 1 < list.length, into = more && at > H - X ? (at - (H - X)) / X : 0;
      post.inkFrame(list[i], more ? list[i + 1] : 0, into, Math.min(1, (X + at) / (H + X)), more ? (into * X) / (Hs[i + 1] + X) : 0, R.seed + 7.31 * i, grown, R.uv[0], R.uv[1], R.col, R.duv[0], R.duv[1], R.wide, R.size, figs[i], more ? figs[i + 1] : figs[i], R.col2, R.back, R.line);
    }
  }
  // (a thing that goes on being said after its run, as time stopped is: the one drawing, still)
  else if (by && !R.skip) post.inkFrame(sign > 0 ? 7 : 8, 0, 0, 2, 0, 3.7, 1, R.uv[0], R.uv[1], R.col);
  else post.inkFrame(0);
  post.clock = performance.now() / 1000;
}
// A film's black bars, over and under the view: brought in for a thing that is to be watched while it is played
// (Mahoraga walking through the Shrine; Carmilla going in among her dancers), and taken out after. What is written over the view is put away for as long.
const film = (() => {
  if (typeof document === 'undefined') return () => {};
  const css = document.createElement('style');
  css.textContent = `
    #film i { position: fixed; left: 0; right: 0; height: 0; background: #000; pointer-events: none; z-index: 30; transition: height 0.9s cubic-bezier(0.2, 0.7, 0.2, 1); }
    #film i.t { top: 0; } #film i.b { bottom: 0; }
    body.filmed #film i { height: 12vh; }
    body.filmed #spells, body.filmed #meleeBar, body.filmed #standBar, body.filmed #hint, body.filmed #aim, body.filmed #mylife, body.filmed #book-tip, body.filmed #reset-tip, body.filmed #cut-tip, body.filmed #lockon { opacity: 0 !important; transition: opacity 0.5s ease; }
    body.menued #film, body.titled #film { display: none; }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'film'; el.innerHTML = '<i class="t"></i><i class="b"></i>'; document.body.appendChild(el);
  let on = false;
  return (want) => { if (want !== on) { on = want; document.body.classList.toggle('filmed', on); } };
})();
// (what the staff aims at by itself: his middle, if he is out and before the eye)
const mhAim = (cone) => { if (!mhOut()) return null; const c = mhMid(), f = new THREE.Vector3(); camera.getWorldDirection(f); return c.clone().sub(camera.position).normalize().dot(f) > Math.cos(cone) ? c : null; };
if (spells && slashes) {
  spells.slashes = slashes; if (rival) rival.slashes = slashes;
  const segD = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); return a.clone().addScaledVector(ab, t).distanceTo(p); };
  slashes.hit = (owner, a, b, s) => {
    if (owner === 'me' && mhOut()) { const c = mhMid(); if (segD(c, a, b) < 2.4) { bossOf().gash(a, b, 0.7, 'lattice'); bossOf().harm('lattice', 160, c, s.dir.clone().setY(0).normalize(), 4); return true; } }
    if (owner === 'me' && rival?.present) { const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z); if (segD(c, a, b) < 1.4) { rival.warded?.(16, 'slash', 0.25); rival.knock(s.dir.clone().setY(0).normalize().multiplyScalar(11).setY(3)); impact?.hit(c, 0.06); return true; } }
    if (owner === 'rival') { const c = new THREE.Vector3(walker.feet.x, walker.feet.y + 1.1, walker.feet.z); if (segD(c, a, b) < 1.2) { life?.hurt('you', 14, 'slash', 0.3); walker.vel.addScaledVector(s.dir.clone().setY(0).normalize(), 8); walker.vel.y = Math.max(walker.vel.y, 3); walker.grounded = false; impact?.hit(c, 0.05); return true; } }
    return false;
  };
  slashes.clash = (at) => rival?.clashAt(at);
  // (a Cleave through a flying slash: the slash in two, and the Cleave's runes written along its line there, the
  // instant struck, and space broken as glass along the cut)
  slashes.cutSeen = (at, sheet) => {
    const along = new THREE.Vector3().crossVectors(sheet.n, new THREE.Vector3(0, 1, 0)); if (along.lengthSq() < 0.05) along.copy(sheet.e1); along.normalize();
    for (let k = -2; k <= 2; k++) sigils.add(at.clone().addScaledVector(along, k * 2.6), sheet.n.clone(), 1.4 - 0.2 * Math.abs(k), k % 2 ? [3, 2.9, 2.8] : [2.8, 0.18, 0.1], { life: 0.9, spin: 3 * (k % 2 ? -1 : 1) });
    impact.hit(at.clone(), 0.22, 0.45);
    sky?.glassLine?.(at.clone().addScaledVector(along, -4), at.clone().addScaledVector(along, 4), 9, 200);
    sound?.cue('clash', { p: at.clone() });
  };
}
if (spells && grid && rival) spells.gridPassed = (C, w) => { if (mhOut()) { const c = mhMid(); if (grid.within(c, C, w)) { bossOf().harm('lattice', 250, c); for (let k = 0; k < 3; k++) bossOf().gash(c.clone().add(new THREE.Vector3(Math.random() * 3 - 1.5, Math.random() * 4 - 2, Math.random() * 3 - 1.5)), c.clone().add(new THREE.Vector3(Math.random() * 3 - 1.5, Math.random() * 4 - 2, Math.random() * 3 - 1.5)), 0.8, 'lattice'); } } if (rival.present && grid.within(new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), C, w)) rival.warded(25, 'grid', 1); };
// (Red throws the rival and Blue drags it; Blue draws in fire and Zoltraak's shots, either side's)
if (earth) { earth.rival = foeFor('stone', 12); earth.block = (a, b) => !mhOut() && rival.guard.between(a, b, 2) >= 0; }
// Circles of runes as spells are cast, and impact frames as blows land
const sigils = createSigils({ scene }), impact = createImpact();
if (spells) spells.sigils = sigils;
if (gojo) gojo.sigils = sigils;
if (rival) { rival.sigils = sigils; rival.impact = (p, long = 0.06, f) => impact.hit(p, long, f, true); }
if (earth) earth.impact = (p) => impact.hit(p, 0.06);
// Melee: Tab goes from spells to the staff and fists and back; its bar takes the spells' place, and the view is
// from behind while it is in hand (melee.js)
let thirdBefore = third;
const meleeBar = spellBar(document.getElementById('meleeBar'), MELEE);
// (put away for now: only with ?melee in the address)
const melee = spells && q.has('melee') ? createMelee({ world, fx, camera, walker, heard: (what, o) => sound?.cue(what, o), sigils, impact, bar: meleeBar, onToggle: (on) => { if (on && guardian?.standOn) guardian.toggle(false); spells.melee = on; spellsBar.shown?.(!on); meleeBar.shown?.(on); me?.sheathe?.(on); if (on) { thirdBefore = third; if (me) third = true; } else third = thirdBefore; } }) : null;
if (melee) melee.rival = rival;
// Sky Manipulation, on the 3 (sky.js): it drags and throws the rival, and turns what flies through it
const sky = spells ? createSky({ world, ruin, fx, camera, scene, heard: (what, o) => sound?.cue(what, o), impact }) : null;
// What Sky Manipulation's strand may catch beside the shots it always could (sky.js `things`): whatever is in the air on
// its way to them, of anyone's. The rival's sun; Sister Lize's arrow; what Gilgamesh's treasury has thrown; the slab
// Mahoraga threw; the rival's gusts. Each is taken out of its flight, held in the strand, and sent on where the strand
// is sent: and is theirs then (the sun comes down on the rival, the arrow on her, the blades on him, the slab on him).
const skyGusts = new Map();
const skyThings = () => {
  const out = [];
  const z = rival?.zenith;
  if (z?.flying) out.push(skyThings.sun ??= { get p() { return z.centre; }, col: [1.8, 0.9, 0.2], big: 3.5, seize: () => z.seize(), carry: (p) => z.carry(p), loose: (way) => { if (!way) { z.throwTo(null); return; } const to = rival.present ? new THREE.Vector3(rival.feet.x, 0, rival.feet.z) : z.centre.clone().addScaledVector(way, 60); z.throwTo(to); } });
  const a = lize?.arrow; if (a) out.push(a);
  for (const t of king?.flying ?? []) out.push(t);
  const r = mahoraga?.rock; if (r) out.push(r);
  for (const g of rival?.gusts ?? []) {
    let t = skyGusts.get(g);
    if (!t) { const at = new THREE.Vector3(); t = { g, col: [0.9, 1.3, 1.2], big: 1.6, get p() { return at.set(g.x, world.ground(g.x, g.z) + 1.3, g.z); }, seize() { const i = rival.gusts.indexOf(g); if (i < 0) return false; rival.gusts.splice(i, 1); return true; }, carry(p) { g.x = p.x; g.z = p.z; }, loose(way) { skyGusts.delete(g); if (!way) return; const l = Math.hypot(way.x, way.z) || 1; spells.gusts.push({ x: g.x, z: g.z, dx: way.x / l, dz: way.z / l, t: 0, life: 1.5, wide: g.wide ?? 5, speed: 24, hit: new Set() }); } }; skyGusts.set(g, t); }
    out.push(t);
  }
  if (skyGusts.size > 24) for (const g of skyGusts.keys()) if (!rival?.gusts.includes(g)) skyGusts.delete(g);
  return out;
};
if (sky) { sky.things = skyThings; if (rival) rival.glassLine = (a, b, sp, n) => sky.glassLine(a, b, sp, n); spells.sky = sky; sky.hand = (out) => (me?.held?.hand && third && !free ? me.held.hand(out) : null); sky.rival = foeFor('space', 10); sky.bolts = () => [spells.bolts, rival?.bolts ?? []]; sky.purples = () => [purple, gojo?.hollow, rival?.purple, rival?.gojo?.hollow]; sky.zolts = () => [zoltraak, rival?.zoltraak]; sky.mine = { bolts: spells.bolts, zolt: zoltraak }; }
// (the Shrine's small cuts hurt whoever they pass through: the rival, or the dummy)
// Uro's domain (cloth.js): raised by the Domain with Sky Manipulation's key; what it takes is the rival's, what it throws ours
const cloth = spells ? createCloth({ world, ruin, fx, camera, heard: (what, o) => sound?.cue(what, o), impact, glass: (a, b, sp, n) => sky?.glassLine(a, b, sp, n) }) : null;
if (cloth) { spells.cloth = cloth; cloth.rival = foeFor('cloth', 10); cloth.me = () => walker.feet; cloth.foes = () => ({ bolts: [rival?.bolts ?? []], zolts: [rival?.zoltraak], purples: [rival?.purple, rival?.gojo?.hollow] }); cloth.mine = { bolts: spells.bolts, zolt: zoltraak }; cloth.held = () => Boolean(sky?.holding.rival); if (rival) rival.skew = (out, from) => cloth.skew(out, from); }
// The Unlimited Void (void.js): whoever is hostile in it is held there, its own clock given no time (as the spell of
// Time gives it none), shaking, slowly harmed through its own harm; not whoever plays, nor their Mahoraga.
const voidHold = spells?.domain?.void ? createVoidHold({ domain: spells.domain, you: walker, player, targets: [
  { name: 'mahoraga', adapts: true, on: () => Boolean(mahoraga?.wild?.entity?.alive && mahoraga.wild.phase === 'fight'), at: () => mahoraga.wild.entity.pos, root: () => mahoraga.wild.root, hurt: (n, at) => mahoraga.wild.harm('unlimited', n, at), turn: (n) => mahoraga.wild.adapted?.('unlimited', n) },
  ...[['lize', () => lize], ['king', () => king], ['briar', () => briar], ['carmilla', () => carmilla]].map(([name, B]) => ({ name, on: () => Boolean(B()?.entity?.alive && B().phase === 'fight'), at: () => B().entity.pos, root: () => B().body?.root, hurt: (n, at) => B().harm('unlimited', n, new THREE.Vector3(at.x, at.y + 1, at.z)) })),
  // (the rival is given a tenth of it, as it is of every spell; a little at a time, so its ward is not sounded each frame)
  { name: 'rival', every: 5, on: () => Boolean(rival?.present), at: () => rival.feet, root: () => rival.figure, hurt: (n) => rival.warded(n / 10, 'unlimited', 0) },
] }) : null;
// Astral Firmament (cosmos.js): hostile bosses (never tamed Mahoraga, never whoever plays) and the rival / dummy.
if (spells?.domain?.cosmos) {
  const wAt = new THREE.Vector3(), wN = new THREE.Vector3();
  const bossEntries = [
    ['mahoraga', () => mahoraga?.wild],
    ['lize', () => lize],
    ['king', () => king],
    ['briar', () => briar],
    ['carmilla', () => carmilla],
  ].map(([name, getB]) => ({
    name,
    isRival: false,
    alive: () => { const B = getB(); return Boolean(B?.entity?.alive && B.phase === 'fight'); },
    at: (out) => {
      const B = getB();
      if (name === 'carmilla') { const m = B.marks?.(); if (m?.length > 1) return out.copy(m[1]); }
      const E = B.entity;
      return out.set(E.pos.x, E.pos.y + E.height * 0.55, E.pos.z);
    },
    harm: (amount, at, dir, push, lift, chill, kind = 'cosmos') => {
      const B = getB();
      if (!B?.entity?.alive) return;
      B.harm(kind, amount, at, dir, push, lift);
      if (chill > 0 && B.entity.status) B.entity.status.chill = Math.min(1, B.entity.status.chill + chill);
    },
  }));
  const rivalEntry = {
    name: 'rival',
    isRival: true,
    alive: () => Boolean(rival?.present && !life?.isDown?.('rival') && (!bossOf() || !rival.dummy)),
    at: (out) => out.set(rival.feet.x, rival.feet.y + 1.1, rival.feet.z),
    wardBlock: (a, b, much) => {
      const i = rival?.guard?.between?.(a, b, much) ?? -1;
      return i >= 0 ? { at: rival.guard.where(i, wAt), n: rival.guard.normal(i, wN) } : null;
    },
    harm: (amount, at, dir, push, lift, _chill, kind = 'cosmos') => {
      if (!rival?.present) return;
      rival.warded?.(amount, kind, 0.04);
      if ((push > 0 || lift > 0) && dir) rival.knock?.(dir.clone().multiplyScalar(push).setY(lift));
    },
  };
  spells.domain.cosmos.targets = () => {
    const out = [];
    for (let i = 0; i < bossEntries.length; i++) if (bossEntries[i].alive()) out.push(bossEntries[i]);
    if (rivalEntry.alive()) out.push(rivalEntry);
    return out;
  };
}
if (spells?.domain) spells.domain.victims = () => [
  ...(rival?.present ? [{ p: new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), hurt: (n) => rival.warded(n, null, 0) }] : []),
  // (Mahoraga walks through the Shrine: each small cut that passes through him is a wound on him, which closes)
  ...(mahoraga?.marks() ?? []).map((p) => ({ p, hurt: (n) => { const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(0.7); mahoraga.gash(p.clone().sub(d), p.clone().add(d), 0.4, 'shrine'); mahoraga.harm('shrine', 9 * n, p); } })),
  ...(lize?.marks() ?? []).map((p) => ({ p, hurt: (n) => lize.harm('shrine', 6 * n, p) })),
  ...(king?.marks() ?? []).map((p) => ({ p, hurt: (n) => king.harm('shrine', 6 * n, p) })),
  ...(briar?.marks() ?? []).map((p) => ({ p, hurt: (n) => briar.harm('shrine', 6 * n, p) })),
  ...(carmilla?.marks() ?? []).map((p) => ({ p, hurt: (n) => carmilla.harm('shrine', 6 * n, p) })),
];
// Life: both are hurt by what strikes them; at none, one is down, and stands again a few seconds later (life.js)
const life = rival ? createLife() : null;
// the guardian: out at their shoulder while the spell of time is in hand; its other button, a barrage of blows
// (its own bar, on 8: each move sent along a way drawn as the Cleave is; 8 again, back to the spells. Time keeps its
// place on the bar, and is taken by the wheel)
const standBar = spellBar(document.getElementById('standBar'), STAND);
const guardian = spells ? createGuardian({ scene, fx, ruin, time, impact, bar: standBar, ground: (x, z) => world.ground(x, z), dig: (x, z, r, d) => { if (world.digs && world.ground(x, z) > world.water + 0.05) world.dig(x, z, r, d); }, chip: (x, z, r, d) => world.chip?.(x, z, r, d), heard: (what, o) => sound?.cue(what, o), onToggle: (on) => { if (on && melee?.on) melee.toggle(); spells.melee = on; spellsBar.shown?.(!on); standBar.shown?.(on); } }) : null;
if (guardian) { guardian.foe = () => (mhOut() ? mhMid() : rival?.present ? new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z) : null); }
// (the dial of time is written behind the guardian only, not across the sky)
if (guardian && time) time.sky = false;
// (struck: thrown the way the blow goes, `dir`, as hard as `power`; the last blow of the rush hardest of all)
if (guardian) guardian.hit = (p, heavy, dir, power = 3, big = false, far = 0) => {
  // (Mahoraga: a great body to strike, and hard to move; each blow a blow to him, the last of the rush the hardest)
  if (mhOut()) { const c = mhMid(); if (c.distanceTo(p) > (big ? 4.6 : heavy ? 4 : 3.2)) return false; const d = (dir ?? p.clone().sub(camera.position)).clone().setY(0).normalize(); bossOf().harm('stand', big ? 120 : heavy ? 75 : 10, c, d, far ? 34 : big ? 24 : heavy ? 14 : 2.5, far || big ? 7 : 0); if (big || far) impact.hit(c, 0.12); return true; }
  if (!rival?.present) return false; const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z); if (c.distanceTo(p) > (big ? 3.2 : heavy ? 2.6 : 1.8)) return false; rival.warded?.(big ? 10 : heavy ? 6 : 1, 'guardian', heavy ? 0.2 : 0.06);
  // (thrown `far` metres along the ground the way the blow went, a little up: as fast as that takes, carried 1.7 s and slowing)
  if (far) { const h = (dir ?? new THREE.Vector3(0, 0, 1)).clone().setY(0); if (h.lengthSq() < 1e-4) h.set(0, 0, 1); h.normalize(); const secs = 1.7, drag = 0.9, sp = (far * drag) / (1 - Math.exp(-drag * secs)); const v = h.multiplyScalar(sp); v.y = Math.max(4, (dir?.y ?? 0) * 14); throwRival(v, secs, drag); impact.hit(c, 0.16); return true; }
  const v = (dir ?? p.clone().sub(camera.position).setY(0).normalize()).clone().multiplyScalar(power); if (heavy) v.y = Math.max(v.y, 3); else v.y = 0; throwRival(v, big ? 1.6 : heavy ? 1.4 : 0.6, heavy ? 1.2 : 3); if (heavy) impact.hit(c, big ? 0.2 : 0.12); return true; };
if (guardian && rival) guardian.foeFigure = () => rival.figure;
// (the barrage's cuts: whoever is across one is struck and driven back along the look, the more the more of them)
if (barrage) {
  const segD2 = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); return a.clone().addScaledVector(ab, t).distanceTo(p); };
  barrage.target = () => { const m = mhAim(0.3); if (m) return m; if (!rival?.present) return null; const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), f = new THREE.Vector3(); camera.getWorldDirection(f); return c.clone().sub(camera.position).normalize().dot(f) > Math.cos(0.3) && c.distanceTo(camera.position) < 60 ? c : null; };
  barrage.hit = (at, a, b, dir, k) => {
    const flat = dir.clone().setY(0).normalize();
    // (the Penitent's great briars: whatever of them a cut goes across is cut, wherever he is)
    briar?.cut?.(camera.position, a, b);
    // (Carmilla's dancers: whichever of them a cut goes across is gone)
    carmilla?.cut?.(camera.position, a, b);
    if (mhOut()) { const c = mhMid(); if (segD2(c, a, b) < 3.2) {
      // (a cut across him takes him apart along it, as the Cleave does, or cuts again the pieces of him it meets; it hurts as one of its cuts)
      const eye = camera.position.clone(), va = a.clone().sub(eye), vb = b.clone().sub(eye), n = new THREE.Vector3().crossVectors(va, vb).normalize(), e1 = va.clone().normalize(), e2 = new THREE.Vector3().crossVectors(n, e1).normalize();
      const cut = bossOf().sunder({ eye, n, e1, e2, theta: Math.atan2(vb.dot(e2), vb.dot(e1)), reach: Math.max(va.length(), vb.length()) + 4 }, 'barrage', 26 + 30 * k);
      if (!cut) { bossOf().gash(a, b, 0.25 * k, 'barrage'); bossOf().harm('barrage', 26 + 30 * k, c); }
      bossOf().harm('barrage', 0, c, flat, 4 + 4 * (1 - k));
    } }
    if (rival?.present) { const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z); if (segD2(c, a, b) < 1.8) { rival.warded?.(Math.round(2 + 3 * k), 'slash', 0.05); throwRival(flat.multiplyScalar(5 + 4 * (1 - k)).setY(1.2), 0.45, 3); } }
  };
}
// (struck while time is stopped: the throws are added up, and given all at once when time goes on; at most three
// blows' worth. Otherwise at once.)
const heldThrow = { v: new THREE.Vector3(), secs: 0, drag: 3, n: 0 };
function throwRival(v, secs, drag) {
  if (time && time.phase !== 'idle') { heldThrow.v.add(v); heldThrow.secs = Math.max(heldThrow.secs, secs); heldThrow.drag = Math.min(heldThrow.drag, drag); heldThrow.n++; return; }
  rival.knock(v, secs, drag);
}
function letThrowGo() {
  if (!heldThrow.n || (time && time.phase !== 'idle')) return;
  const most = 3 * 40; if (heldThrow.v.length() > most) heldThrow.v.setLength(most);
  rival?.knock(heldThrow.v.clone(), heldThrow.secs + 0.3 * Math.min(2, heldThrow.n - 1), heldThrow.drag);
  heldThrow.v.set(0, 0, 0); heldThrow.secs = 0; heldThrow.drag = 3; heldThrow.n = 0;
}
if (life) {
  rival.onHurt = (n, key, gap) => { const t = life.hurt('rival', n, key, gap); if (t >= 15) impact.hit(new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), t >= 40 ? 0.12 : 0.07); };
  rival.onHurtThem = (n, key, gap) => { const t = life.hurt('you', n, key, gap); if (t > 0) melee?.struck(); if (t >= 15) impact.hit(new THREE.Vector3(walker.feet.x, walker.feet.y + 1.1, walker.feet.z), t >= 40 ? 0.12 : 0.07, 0.5, true); };
  // (one of the two brought down: the fight is over, versusDown; whoever plays stands again where they began, and is
  // then asked what next)
  life.onDown = (who) => { if (MODE === 'rival') versusDown(who); else if (who === 'rival' && rival.present) rival.toggle(); };
  life.onUp = (who) => { if (who === 'you') { const s = world.start; walker.place(s.x, s.z, s.yaw); walker.vel.set(0, 0, 0); rival.rest(3); if (MODE === 'rival' && versus.over) versus.wait = 0.8; } else if (!rival.present && MODE !== 'rival') rival.toggle(); };
}
let training = null;
// For now a target dummy stands in the rival's place (B: the rival, and back)
if (rival && life) {
  rival.dummy = true; life.dummy = true;
  training = createTraining({ rival });
  const sp = new THREE.Vector3();
  life.where = () => { if (!rival.present) return null; sp.set(rival.feet.x, rival.feet.y + 2.1, rival.feet.z).project(camera); return sp.z < 1 ? { x: (sp.x * 0.5 + 0.5) * innerWidth, y: (-sp.y * 0.5 + 0.5) * innerHeight } : null; };
}
if (gojo) { gojo.target = () => { const m = mhAim(0.3); if (m) return m; if (!rival?.present) return null; const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), f = new THREE.Vector3(); camera.getWorldDirection(f); return c.clone().sub(camera.position).normalize().dot(f) > Math.cos(0.3) ? c : null; }; gojo.rival = foeFor('red', 10, { pull: 0.07, kinds: { tug: 'lapse', step: 'lapse', blue: 'blue', bluecrush: 'blue', redshot: 'redshot', redburst: 'red', red: 'red', bloom: 'nuke', nuke: 'nuke' } }); gojo.bolts = () => [spells.bolts, rival?.bolts ?? []]; if (zoltraak) zoltraak.sink = (p) => gojo.sink(p) ?? sky?.sink(p) ?? null; if (rival) rival.zoltraak.sink = (p) => gojo.sink(p) ?? sky?.sink(p) ?? null; }
if (zoltraak && rival) { zoltraak.block = (a, b) => { const i = rival.guard.between(a, b, 1); return i >= 0 ? { at: rival.guard.where(i, new THREE.Vector3()), n: rival.guard.normal(i, new THREE.Vector3()) } : null; }; zoltraak.passed = (a, b, great) => { if (mhOut()) { const c = mhMid(), ab = b.clone().sub(a), t = Math.max(0, Math.min(1, c.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()))); if (a.clone().addScaledVector(ab, t).distanceTo(c) < (great ? 3.6 : 2.4)) { bossOf().harm('zoltraak', great ? 120 : 5, c, ab.setY(0).normalize(), great ? 8 : 0.5); } } return rival.passedBy(a, b, great); }; zoltraak.pierce = (p, r) => rival.guard.ball(p, r); zoltraak.target = () => { const m = mhAim(0.22); if (m) return m; if (!rival.present) return null; const c = new THREE.Vector3(rival.feet.x, rival.feet.y + 1.1, rival.feet.z), f = new THREE.Vector3(); camera.getWorldDirection(f); return c.clone().sub(camera.position).normalize().dot(f) > Math.cos(0.22) ? c : null; }; }
fitting.push(() => post.resize());
lap('staff');

// Sound. A film of the game is made with no clock and no sound card: then the sound is worked out alongside, frame by
// frame, only when it is asked for (?capture&sound=<seconds>).
// (If a browser will not make it, the game is played without: it is never a reason not to load.)
// (the bosses' own music, made with the title's: music.js `createBossMusic`)
let bossMusic = null;
const coming = (phase) => phase === 'summon' || phase === 'fight';
const sound = q.has('nosound') || (capture && !q.get('sound')) ? null : (() => { try { return createSound({ offline: capture ? Number(q.get('sound')) : 0, lite: !capture && (phone || grade.name === 'low') }); } catch (e) { console.warn('no sound:', e); return null; } })();
if (sound && !capture) {
  for (const what of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(what, () => sound.wake());
}

if (sound && spells) spells.hear = (what, o) => sound.cue(what, o);

// The duel: you and the other wizard, by the same rules.
const duel = duelling && me && other ? createDuel({ world, air, fx, scene, camera, walker, staff, me, other, sound, dom: capture ? null : renderer.domElement, view: () => third, skill: q.has('bot') ? Math.min(1, Math.max(0, Number(q.get('bot')))) : 0.2, calm: q.has('calm') || testing, asleep: q.has('asleep'), dev, set: q.get('rules') ?? 'duel' }) : null;
input.duelMode = Boolean(duel);
// Another player to fight, where the game is played on Patch (net.js); what the page does about it is said further down.
let onNet = null;
const net = duel ? createNet({ duel, onChange: (s) => onNet?.(s) }) : null;
if (duel) { document.getElementById('spells').hidden = true; const h = document.getElementById('hint'); if (h) h.innerHTML = `WASD move &middot; Space jumps, again in the air &middot; Shift dashes, upward with Space<br>Left button throws fire, hold for more &middot; Right button wards &middot; F raises a wall &middot; Q or the wheel sets an explosion &middot; hold E for frost${dev ? ' &middot; T calms or stills the rival' : ''} &middot; V changes the view &middot; P pauses &middot; H hides this${dev ? '<br>5 6 7 8 9 0 change the rules' : ''}`; }

// The one clock. Everything that moves is a function of it; `pace` is how fast it runs (1 as a rule).
const clock = { pace: 1 };
let padCast = false, quietNow = false;
let free = null;
let shaking = 0;
const blastAt = new THREE.Vector3(), behind = new THREE.Vector3(), anchor = new THREE.Vector3(), eyeAt = { position: new THREE.Vector3() };
// (how many times a boss has taken whoever plays elsewhere in one frame, as last seen: the eye goes with them that frame)
let eyeCut = 0;
// (thrown up off their feet by a blow: the eye rises only part of the way with them (THROWN_RISE of how high they are
// over what is under them, and never held more than THROWN_SINK m below where it would be, nor brought nearer the
// ground under it than THROWN_FLOOR for it), stands THROWN_BACK m further back where there is room behind for it, and,
// held on no one, their look is turned toward whoever threw them (lockon.js), drawn between the two. All of it by how
// high the blow has them: nothing under THROWN_LOW m, the whole from THROWN_HIGH m (a hop under a claw does nothing),
// eased in and out; nothing of what the blow does to them changed. Carmilla's round threw them 3 m up with the eye
// riding up behind them: she came down under it and was lost, or, held on her, the eye looked down at her on the grass
// from above. false: as it was)
const THROWN_EYE = true, THROWN_RISE = 0.4, THROWN_SINK = 2, THROWN_BACK = 1.4, THROWN_FLOOR = 1.2, THROWN_LOW = 1.2, THROWN_HIGH = 2.5;
const thrownEye = { on: false, by: null, k: 0, drop: 0, back: 0, room: 1, mine: false };
// (how high they are over the ground or the roof under them, not over where they were struck from; and how far the eye is held below them for it)
const thrownHigh = () => Math.max(0, walker.feet.y - (world.walk ?? world.ground)(walker.feet.x, walker.feet.z, walker.feet.y));
const thrownSink = () => (thrownEye.k > 0 ? thrownEye.k * Math.min(THROWN_SINK, (1 - THROWN_RISE) * thrownHigh()) : 0);
const thrownWay = new THREE.Vector3();
// The sandbox put back as it was: the buildings raised again, every tree standing, the ground unburnt and unfrozen,
// the earth untorn, no fire anywhere, nothing in the air. Whoever plays stays where they stand. (R, or the top button held.)
const state0 = world.state.data.slice(), woods0 = world.trees.map((t) => (t ? [t.burnt ?? 0, t.frost ?? 0] : null));
const resetTip = document.getElementById('reset-tip');
if (resetTip) resetTip.hidden = Boolean(duel) || !spells || capture;
const wideQ = new THREE.Quaternion(), wideM = new THREE.Matrix4();
// (the eye kept out of the ground and out of what is built: the way from what it looks at out to it, how much of that
// way it is let go just now (1: all of it), and whether it has come in so near whoever plays that their own figure is in its way)
const seeWay = new THREE.Vector3();
let seeK = 1, seeNear = false;
function resetMeadow() {
  if (!spells || duel) return;
  if (resetTip) { resetTip.classList.add('done'); setTimeout(() => resetTip.classList.remove('done'), 450); }
  spells.reset();
  clearDusk(air);
  time.forget();
  // (the ground first, filled where it was dug: then what stands on it is put back)
  world.unbare(0);
  ruin?.reset();
  golem?.reset();
  rival?.reset();
  rival?.rest(3);
  player.clear();
  melee?.clear();
  life?.reset();
  sigils.clear();
  fire.reset();
  world.state.data.set(state0); world.state.touch();
  world.trees.forEach((t, i) => { if (!t || !woods0[i]) return; t.burnt = woods0[i][0]; t.frost = woods0[i][1]; t.burning = 0; t.warm = 0; t.shake = 0; world.treeChanged(t); });
}
// The sandbox has the duel's dash: the same bound on a gust, as far and as fast (duel.js, RULES.dash), upward with a
// jump held, and one to spend at a time. Shift, or the right one of a pad's four. It has no medallion: it is not a spell.
// (In the sandbox it has no wait, and it lets him go into a glide: as it sets him down he is lifted a little and comes
// down slowly, carried on along the way it went, for GLIDE seconds or until he lands.)
// (the eye held on a foe: the middle button of the mouse; lockon.js)
const rivalMark = { foe: true, solid: true, height: 1.8, get alive() { return Boolean(rival?.present) && !life?.isDown?.('rival'); }, get pos() { return rival.feet; } };
// (the Domain's kinds, as a phone asks which: touch.js)
const DOMAIN_ALL = Object.entries(DOMAINS).map(([key, d]) => ({ key, kind: d.kind, name: d.name, hint: d.kind === 'void' ? 'Hold for the full Void' : '' }));
let domainPicks = null, domainPicksFor = '';
const DOMAIN_PICKS = () => {
  const sig = `${Boolean(domain?.void)}${Boolean(domain?.cosmos)}`;
  if (sig !== domainPicksFor) { domainPicksFor = sig; domainPicks = DOMAIN_ALL.filter((d) => (domain?.void || d.kind !== 'void') && (domain?.cosmos || d.kind !== 'cosmos')); }
  return domainPicks;
};
const lockon = spells && !duel ? createLockOn({ camera, walker, entities, player, others: () => (rival ? [rivalMark] : []) }) : null;
const hop = { t: 0, way: [0, 0], up: 0, far: 0, wait: 0, since: 9, glide: 0, want: 0, wantDive: false, v: [0, 0], took: [0, 0], ground: false, fov: 0, chain: 0 }, HOP_COLOUR = [0.75, 0.95, 1], GLIDE = 1.4;
// (The sandbox's dash is its own, the duel keeping its rules: half as far and a third as long; one may be begun before the last
// has done, as soon as `again` of it has gone by, and a press made too soon is kept that long (`keeps`) and answered
// then; he is not thrown from one way to the next but brought round to it; begun and ended on the ground, it sets him
// down running, with no lift and no glide.)
const GUST = { far: 3.75, up: 2.7, down: 3.8, takes: 0.16, again: 0.11, keeps: 0.18, carry: 7 };
function gustOn(dt, inp) {
  const D = GUST;
  hop.wait = Math.max(0, hop.wait - dt); hop.want = Math.max(0, hop.want - dt);
  // (in Sister Lize's chains there is no gust to ride in the air, nor upward: he is kept to the ground)
  const chained = Boolean(lize?.chained || king?.chained);
  if (chained) { if (!walker.grounded || inp.jumpHeld) { inp.dash = false; inp.dive = false; hop.want = 0; hop.wantDive = false; } if (hop.t > 0 && hop.up > 0) hop.t = Math.min(hop.t, 1e-4); }
  const askDive = !walker.grounded && (inp.dive || (inp.dash && inp.diveHeld));
  if (askDive) { hop.want = D.keeps; hop.wantDive = true; }
  else if (inp.dash) { hop.want = D.keeps; hop.wantDive = false; }
  if (hop.want > 0 && (hop.t <= 0 || D.takes - hop.t >= D.again) && hop.wait <= 0 && !paused) {
    const sy = Math.sin(walker.yaw), cy = Math.cos(walker.yaw), x = inp.move.y * sy - inp.move.x * cy, z = inp.move.y * cy + inp.move.x * sy, l = Math.hypot(x, z);
    const chain = hop.t > 0 || hop.since < 0.12;
    // (begun from another: he keeps the way the last was taking him, and is brought round; begun fresh, the gust
    // takes him up as he is going, and brings that round the same way: his own going is the gust's from then)
    // (he has gone this frame's part of that already, on his own feet)
    if (hop.t <= 0) { hop.v[0] = hop.took[0] = walker.vel.x; hop.v[1] = hop.took[1] = walker.vel.z; walker.vel.x = 0; walker.vel.z = 0; }
    if (hop.wantDive && !walker.grounded) { hop.up = l > 0.1 ? -0.87 : -1; hop.way = l > 0.1 ? [(x / l) * 0.5, (z / l) * 0.5] : [0, 0]; hop.far = D.down; hop.wantDive = false; }
    else if (inp.jumpHeld) { hop.up = l > 0.1 ? 0.87 : 1; hop.way = l > 0.1 ? [(x / l) * 0.5, (z / l) * 0.5] : [0, 0]; hop.far = D.up; }
    else { hop.up = 0; hop.way = l > 0.1 ? [x / l, z / l] : [sy, cy]; hop.far = D.far; }
    // (one after another without a breath between, each goes a little less far than the last, to a point)
    hop.chain = chain ? hop.chain + 1 : 0; hop.far *= Math.max(0.78, 1 - 0.07 * hop.chain);
    hop.ground = walker.grounded && hop.up === 0;
    hop.t = D.takes; hop.wait = 0; hop.glide = 0; hop.want = 0;
    // (where he left: a ring of runes, and the grass's leaves thrown up; fewer when one follows on another)
    const f = walker.feet, n = chain ? 6 : 12;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; fx.spawn({ kind: 7, x: f.x + Math.cos(a) * 0.7, y: f.y + 0.25, z: f.z + Math.sin(a) * 0.7, vx: Math.cos(a) * 1.5, vy: 0.8, vz: Math.sin(a) * 1.5, life: 0.5, size: [0.2, 0.3], colour: HOP_COLOUR }); }
    for (let i = 0; i < (chain ? 6 : 14); i++) fx.spawn({ kind: 4, x: f.x + fx.rnd(0.5), y: f.y + 0.2, z: f.z + fx.rnd(0.5), vx: -hop.way[0] * 3 + fx.rnd(2), vy: 2 + 2 * Math.random(), vz: -hop.way[1] * 3 + fx.rnd(2), life: 0.9 + 0.6 * Math.random(), size: [0.07, 0.07], colour: [0.36, 0.7, 0.24], grav: -6, drag: 1, spin: fx.rnd(8) });
    sound?.cue('windThrow', { charge: 0 });
    buzz(0.18, 0.24, 65);
  }
  if (hop.t > 0) {
    // (fast as it takes him, hardly slower until it sets him down; he does not fall while it has him. How he goes is brought
    // toward that, quickly: so one begun out of another, another way, comes round in a curve)
    const sp = (hop.far / D.takes) * 1.6 * (hop.t / D.takes) ** 0.6, f = walker.feet, k = 1 - Math.exp(-dt * 14);
    // (his speed is brought toward the gust's; and his way is turned toward it, as fast as he can turn and no faster,
    // keeping his speed through the turn. Only when he is sent back nearly the way he came is he slowed and sent)
    const wl = Math.hypot(hop.way[0], hop.way[1]), cur = Math.hypot(hop.v[0], hop.v[1]);
    let turn = wl > 0.01 && cur > 0.8 ? Math.atan2(hop.way[0], hop.way[1]) - Math.atan2(hop.v[0], hop.v[1]) : 0; turn -= Math.round(turn / 6.2832) * 6.2832;
    if (wl < 0.01 || cur <= 0.8 || Math.abs(turn) > 2) { hop.v[0] += (hop.way[0] * sp - hop.v[0]) * k; hop.v[1] += (hop.way[1] * sp - hop.v[1]) * k; }
    else {
      const ang = Math.atan2(hop.v[0], hop.v[1]) + Math.max(-15 * dt, Math.min(15 * dt, turn)), now = cur + (sp * wl - cur) * k;
      hop.v[0] = Math.sin(ang) * now; hop.v[1] = Math.cos(ang) * now;
    }
    walker.shove((hop.v[0] - hop.took[0]) * dt, (hop.v[1] - hop.took[1]) * dt); hop.took[0] = hop.took[1] = 0;
    f.y += hop.up * sp * dt; walker.vel.y = 0; walker.hang = true;
    if (hop.up > 0) walker.grounded = false;
    else if (hop.up < 0) {
      const floor = (world.walk ?? world.ground)(f.x, f.z, f.y);
      if (f.y <= floor) { f.y = floor; walker.vel.y = 0; walker.grounded = true; walker.hang = false; hop.t = 0; hop.glide = 0; hop.v[0] = 0; hop.v[1] = 0; buzz(0.35, 0.2, 85); }
    }
    // (the gust he rides is seen: a ribbon of light and moving air where he has just been)
    for (let q = Math.max(2, sp * dt * 7); q > 0; q--) {
      const back = Math.random() * sp * dt, x = f.x - hop.way[0] * back, z = f.z - hop.way[1] * back, y = f.y + 0.25 + 1.5 * Math.random();
      fx.spawn({ kind: 3, x: x + fx.rnd(0.25), y, z: z + fx.rnd(0.25), vx: hop.way[0] * 2 + fx.rnd(0.6), vy: fx.rnd(0.6), vz: hop.way[1] * 2 + fx.rnd(0.6), life: 0.45 + 0.4 * Math.random(), size: [0.14, 0.03], colour: HOP_COLOUR });
      if (q % 2 < 1) fx.spawn({ kind: 5, x, y, z, vx: hop.way[0] * 20, vy: 0, vz: hop.way[1] * 20, life: 0.22 + 0.15 * Math.random(), size: [0.016, 0.016], colour: [0.92, 1, 0.96], alpha: 0.6, rot: 30 + 30 * Math.random() });
    }
    fx.spawn({ kind: 6, x: f.x, y: f.y + 1.0, z: f.z, life: 0.32, size: [1.5, 0.5], colour: HOP_COLOUR, alpha: 0.22 });
  }
  const rode = hop.t; hop.t = Math.max(0, hop.t - dt);
  // (as it sets him down he keeps some of its speed: a jump made then goes far. On the ground still, he is set down
  // running; in the air, he is lifted a little, and glides)
  if (rode > 0 && hop.t <= 0) {
    // (how he is going as it leaves him is how he goes on: no drop to a set speed, and the next takes him up from there)
    const tx = walker.vel.x + hop.v[0], tz = walker.vel.z + hop.v[1], all = Math.hypot(tx, tz), wl = Math.hypot(hop.way[0], hop.way[1]), keep = Math.min(18, Math.max(all, D.carry * wl));
    if (all > 0.5) { walker.vel.x = (tx / all) * keep; walker.vel.z = (tz / all) * keep; } else { walker.vel.x = hop.way[0] * D.carry; walker.vel.z = hop.way[1] * D.carry; }
    hop.v[0] = 0; hop.v[1] = 0; walker.hang = false;
    if (hop.up < 0) { walker.vel.y = -3.5; walker.grounded = false; hop.glide = 0; }
    else if (hop.ground && walker.grounded) hop.glide = 0;
    else { walker.vel.y = hop.up > 0 ? 2.2 : 1.8; walker.grounded = false; hop.glide = GLIDE; }
  }
  if (chained) hop.glide = 0;
  // (and the view opens a little while he goes, and closes after)
  hop.fov += ((hop.t > 0 ? 4.5 : 0) - hop.fov) * Math.min(1, dt * (hop.t > 0 ? 14 : 5));
  // the glide: down slowly, on along the way the dash went, the push dying away; it ends as he lands
  if (hop.glide > 0) {
    hop.glide = Math.max(0, hop.glide - dt);
    if (walker.grounded && hop.glide < GLIDE - 0.15) hop.glide = 0;
    else {
      const k = hop.glide / GLIDE, f = walker.feet;
      walker.vel.y = Math.max(walker.vel.y, -1.4 - 1.2 * (1 - k));
      walker.shove(hop.way[0] * 7 * k * dt, hop.way[1] * 7 * k * dt);
      if (Math.random() < 30 * dt) fx.spawn({ kind: 5, x: f.x + fx.rnd(0.4), y: f.y + 0.4 + 1.2 * Math.random(), z: f.z + fx.rnd(0.4), vx: -hop.way[0] * 6, vy: 0.4, vz: -hop.way[1] * 6, life: 0.4, size: [0.014, 0.014], colour: [0.92, 1, 0.96], alpha: 0.5, rot: 30 + 30 * Math.random() });
    }
  }
  hop.since = hop.t > 0 ? 0 : hop.since + dt;
}
// What is not shown is not placed. Before every drawing three.js goes through every object of the scene and works out
// where it is, shown or not: and most of them are not (the four to be fought, each a body of a hundred and more
// bones, and what they throw, waiting unseen: eleven hundred objects of fourteen hundred). So of the scene's own
// children only those shown are gone into; one that was hidden is placed whole the first time it is shown again.
// (Whoever asks where a hidden thing's bone is asks for it to be worked out then, as they always had to.)
scene.updateMatrixWorld = function (force) {
  const cs = this.children;
  for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.visible) { c.updateMatrixWorld(force || c.userData.unplaced === true); c.userData.unplaced = false; } else c.userData.unplaced = true; }
};
// What the game costs on this machine, shown for whoever asks (F3, Settings, ?perf): perf.js.
const perf = capture ? null : createPerf({ renderer, lines: () => [
  `quality ${grade.name}${grade.auto ? ' (auto)' : ''}   pixel ratio ${renderer.getPixelRatio().toFixed(2)}   shadows ${grade.shadow}`,
  `${PLACE}   ${MODE}${MODE === 'boss' && BOSS ? ' ' + BOSS : ''}   physics ${ruin ? (ruin.asleep ? 'asleep' : 'awake') : 'none'}   memory ${performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : 'n/a'}`,
  // (what the physics, which the card works as well as the picture, costs it: the card's time for one step, how many
  // passes and steps a second it is down to, how much of a frame it may take, how far the world is slowed for it, and
  // how many pieces are live)
  ...(ruin ? [(() => { const c = ruin.card, m = ruin.memory; return `physics step ${c.step.toFixed(1)} ms   ${c.passes} passes ${Math.round(1 / c.every)}/s   share ${c.share.toFixed(2)}   slowed ${Math.round(c.behind * 100)}%   live ${m.live}`; })()] : []),
  `${NAME} ${release.version}`,
  `drawn by ${(cards?.drawn || tidyCard(cardName) || 'a card the browser will not name').slice(0, 56)}${cards?.builtIn ? ' (built-in)' : ''}`,
  ...(cards?.unused ? [`a faster card is unused: ${cards.fast.name}`] : []),
] });
if (q.has('perf')) perf?.toggle(true);
let padTipHtml = () => 'Drag to cut', padDomainTipHtml = () => '', padSkyTip = () => 'Hold: grab the sky \u00b7 Right button: Thin Ice Breaker', isPadDevice = () => false, padAllyKey = () => binds.shortLabel('ally'), padBurdenKey = () => binds.shortLabel('burden'), onGameplayPad = () => {}, cutTipLast = '', kickPrev = 0, hurtPrev = 0, bookWas = false;
function tick(dt) {
  perf?.begin();
  dt = Math.min(dt, 1 / 20);
  if (begun && !paused) telemetry.frame(dt);
  // (a blast all but stops time for the instant it lands)
  // (and the spell of time stops it, and winds it back)
  // (and the Cleave stops it for its instant)
  const pace = (guardian?.pace ?? 1) * (blueMoon?.pace ?? 1) * (zenith?.pace ?? 1) * clock.pace * blast.pace * hole.pace * time.pace * (cleave?.pace ?? 1) * (giant?.pace ?? 1) * (barrier?.pace ?? 1) * (zoltraak?.pace ?? 1) * (gojo?.pace ?? 1) * (rival?.gojo.pace ?? 1) * (rival?.pace ?? 1) * (melee?.pace ?? 1) * (mahoraga?.pace ?? 1) * (book?.pace ?? 1) * (purple?.pace ?? 1), back = time.back;
  // (a singularity opens the eye wider)
  const fovNow = world.fov + (lockon?.fov ?? 0) + hop.fov + hole.fov + (blueMoon?.fov ?? 0) + (zenith?.fov ?? 0) + (doom?.fov ?? 0) + (duel?.fov ?? 0) + (cleave?.fov ?? 0) + (giant?.fov ?? 0) + (purple?.fov ?? 0) + (domain?.fov ?? 0) + (zoltraak?.fov ?? 0) + (gojo?.fov ?? 0) + (rival?.gojo.fov ?? 0) + (rival?.fov ?? 0) + (sky?.fov ?? 0) + (mahoraga?.fov ?? 0) + (lize?.fov ?? 0) + (king?.fov ?? 0) + (briar?.fov ?? 0) + (carmilla?.fov ?? 0) + (duel ? 0 : 9 * Math.sin(Math.PI * Math.min(1, hop.t / RULES.dash.takes)));
  if (Math.abs(camera.fov - fovNow) > 0.01) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
  air.uniforms.uNow.value += dt * pace - dt * back;
  const inp = input.read(dt);
  if (deaf) {
    inp.move.x = inp.move.y = 0; inp.look.x = inp.look.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.dive = inp.diveHeld = false;
    inp.cast = null; inp.spell = 0; inp.zoom = 0; inp.padZoom = 0; inp.padZoomStep = 0; inp.padBook = false; inp.padAlly = false; inp.padBurden = false; inp.padUi = null; inp.padDomain = -1; inp.lock = false; inp.duel = null; inp.view = false; inp.reset = false; inp.resetHold = 0;
  }
  if (!deaf && !menu?.shown && inp.device === 'pad' && !(touch?.on && !padNow())) onGameplayPad();
  if (inp.device === 'pad' && (inp.cast || inp.jump || Math.hypot(inp.move.x, inp.move.y) > 0.2 || Math.hypot(inp.look.x, inp.look.y) > 0.2)) telemetry.activity();
  if (bossGates.size) { if (spells) wantBoss(SPELLS[spells.selected]?.key); for (const [k, o] of [['lize', lize], ['king', king], ['briar', briar], ['carmilla', carmilla]]) if (o && o.phase !== 'idle') wantBoss(k); }
  if (inp.view && me && !book?.shown) { third = !third; telemetry.view(third); }
  duel?.shape(inp);
  // (the book of spells: while it is up the mouse moves its point of light and the view holds still, and nothing is
  // cast under it. It does not break in on a spell that has the look to itself. What it gives back is in hand.)
  if (book && spells && begun) {
    const kept = Boolean(cleave?.locked || giant?.locked || mahoraga?.locked || lize?.locked || king?.locked || briar?.locked || carmilla?.locked), up = book.shown;
    let openedByPad = false;
    if (!book.shown && inp.padBook && !kept && domain?.phase !== 'choose') { book.open(spells.selected, false); openedByPad = true; }
    takeUp(book.hold(Boolean(inp.bookHeld) && (up || !kept), Boolean(inp.bookHit) && !kept, spells.selected, dt));
    if (book.shown && !openedByPad && inp.padUi) takeUp(book.pad(inp.padUi));
    if (!book.shown) wheelHeld = false;
    takeUp(book.wheel(wheelHeld));
    document.body.classList.toggle('booked', book.shown);
    // (a phone: the book's light goes to where the finger is; its arrows turn the leaves)
    const byFinger = Boolean(touch?.on) && book.shown;
    if (byFinger) { const by = touch.bookTurn(); if (by) book.turn(by); const a = touch.bookAim(); if (a) { const pt = book.point; inp.mouse = { x: a.x - pt.x, y: a.y - pt.y }; } }
    if (book.steer(inp.mouse?.x ?? 0, inp.mouse?.y ?? 0, null, dt) || up) {
      inp.steered = true; inp.look.x = 0; inp.look.y = 0; inp.jump = false; inp.jumpHeld = false; inp.dash = false; inp.dive = false; inp.diveHeld = false; inp.strafe = false; inp.lock = false; inp.view = false; inp.reset = false; inp.resetHold = 0; inp.spell = 0; inp.zoom = 0; inp.padZoom = 0; inp.padZoomStep = 0; inp.padDomain = -1; inp.padAlly = false; inp.padBurden = false;
      if (padCast) { padCast = false; spells.release(); }
      spells.release();
    }
    if (byFinger && book.shown && touch.bookLift() && (book.wheeled || book.pointed >= 0 || book.leafward)) takeUp(book.take());
    book.update(dt);
  }
  if (book && begun) {
    if (book.shown && !bookWas) telemetry.bookOpen();
    bookWas = Boolean(book.shown);
  }
  if (domain?.phase === 'choose' && spells && !book?.shown) {
    if (inp.padDomain >= 0) { const key = Object.keys(DOMAINS)[inp.padDomain]; if (key) domain.choose(key); }
    inp.jump = false; inp.jumpHeld = false; inp.dash = false; inp.dive = false; inp.diveHeld = false; inp.padBook = false; inp.reset = false; inp.resetHold = 0; inp.spell = 0;
  }
  if (inp.cast !== null && spells && !book?.shown && !deaf && !paused) {
    if (inp.cast !== padCast) { padCast = inp.cast; if (padCast) { spells.press(); telemetry.cast(SPELLS[spells.selected]?.key); } else spells.release(); }
    if (inp.spell) spells.step(inp.spell);
  } else if (padCast) { padCast = false; spells?.release(); }
  if (inp.padAlly && spells && spells.ally >= 0 && !book?.shown && !deaf && domain?.phase !== 'choose') spells.select(spells.ally);
  if (inp.padBurden && spells && spells.shared >= 0 && !book?.shown && !deaf && domain?.phase !== 'choose') spells.select(spells.shared);
  if ((inp.padZoom || inp.padZoomStep) && spells && !book?.shown && !deaf) spells.adjust(inp.padZoom, inp.padZoomStep);
  if (inp.any) sound?.wake();
  if (inp.reset && !deaf) resetMeadow();
  if (resetTip && !resetTip.hidden) resetTip.style.setProperty('--g', inp.resetHold ?? 0);
  // (while the Cleave is drawn the look moves its brush, and the view holds still)
  // (and while its brush is out he stands where he is; the right button, or a pad's left trigger, puts it away)
  if (cleave?.locked && inp.strafe) cleave.cancel();
  // (and so does Defensive Magic's, while it is drawn)
  // (Defensive Magic's and Zoltraak's take only the look: he can still move, and what is drawn goes with him)
  // (the stand's mark out: the look carries it, and they stand where they are, as for the Cleave)
  if (guardian?.locked) { inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; }
  // (`inp.steered`: a spell has the mouse this frame; thrown, the look is then theirs and is not turned for them (lockon.js))
  if (guardian?.steer(inp.look.x, inp.look.y) || barrier?.steer(inp.look.x, inp.look.y) || zoltraak?.steer(inp.look.x, inp.look.y)) { inp.steered = true; inp.look.x = 0; inp.look.y = 0; inp.spell = 0; }
  // (Uro's domain: while Sky Manipulation is drawn out at a distance, the mouse is a cursor, the view still)
  if (cloth?.steer(inp.look.x, inp.look.y)) { inp.steered = true; inp.look.x = 0; inp.look.y = 0; }
  if (cleave?.steer(inp.look.x, inp.look.y)) { inp.steered = true; inp.look.x = 0; inp.look.y = 0; inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.spell = 0; }
  // (and while a domain waits to be told whose it is, what to press)
  if (cutTip) {
    const waiting = domain?.phase === 'choose';
    cutTip.hidden = !(cleave?.phase === 'aim' || waiting);
    if (!cutTip.hidden) {
      const html = waiting ? (isPadDevice() ? padDomainTipHtml() : escapeKeyLabel(domain.tip)) : padTipHtml();
      if (html !== cutTipLast) { cutTipLast = html; cutTip.innerHTML = html; }
    }
  }
  // (while the giant stands they stand where they are, and turn: he turns with them)
  // (Mahoraga's summoning takes the eye a while, and felled or held by him nothing they press does anything)
  if ((mahoraga?.locked && mahoraga.view.k > 0.3) || (lize?.locked && lize.view.k > 0.3) || (king?.locked && king.view.k > 0.3) || (briar?.locked && briar.view.k > 0.3) || (carmilla?.locked && carmilla.view.k > 0.3)) { inp.look.x = 0; inp.look.y = 0; }
  if (mahoraga?.locked || lize?.locked || king?.locked || briar?.locked || carmilla?.locked) { inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.spell = 0; }
  if (giant?.locked || zenith?.locked) { inp.move.x = 0; inp.move.y = 0; inp.jump = inp.jumpHeld = false; inp.sprint = false; inp.dash = false; inp.spell = 0; }
  // (the Cleave's stopped and slowed time is his as well: he walks, jumps and falls as slowly as the world goes, and
  // only his look is his own. Otherwise he ran about at full speed among things hanging in the air.)
  // (the eye held on a foe turns the way they look toward it, before they are moved)
  if (THROWN_EYE && lockon && !paused) {
    const th = player.thrown, T = thrownEye; T.on = Boolean(th); if (th) T.by = th.by;
    // (a spell that has the mouse while they are thrown (its brush, its mark): the eye is held as it stands until they
    // are down, neither drawn further in nor let out, that nothing moves under what they draw)
    T.mine = T.on && (T.mine || Boolean(inp.steered));
    const want = T.on ? THREE.MathUtils.smoothstep(thrownHigh(), THROWN_LOW, THROWN_HIGH) : 0;
    if (!T.mine) { T.k = T.k + (want - T.k) * (1 - Math.exp(-dt * (want > T.k ? 6 : 2.5))); if (T.k < 1e-3 && want === 0) T.k = 0; }
    T.drop = thrownSink();
    // (the step back only where there is room for it behind them: given up as what is built closes in behind, a little
    // at a time, before the eye would be brought in against it; taken again slowly)
    let room = 1;
    if (T.k > 0 && ruin) {
      const base = 3.3 + 0.5 * lockon.k, cp = Math.cos(walker.pitch);
      thrownWay.set(-Math.sin(walker.yaw) * cp, Math.sin(walker.pitch), -Math.cos(walker.yaw) * cp);
      const hit = ruin.ray(eyeAt.position.copy(walker.feet).setY(walker.feet.y + 1.66), thrownWay, base + THROWN_BACK + 0.6);
      if (hit !== null) room = THREE.MathUtils.clamp((hit - base - 0.6) / THROWN_BACK, 0, 1);
    }
    if (!T.mine || room < T.room) T.room += (room - T.room) * (1 - Math.exp(-dt * (room < T.room ? 10 : 2)));
    T.back = THROWN_BACK * T.room;
  }
  // (a phone: its buttons are the spells carried, the one in hand on its cast; and the Domain's choice is asked of a thumb)
  if (touch?.on) {
    touch.lit(lockon?.on);
    if (spells) { touch.bar(spells.bar, spells.ally, spells.shared); touch.pick(spells.selected); touch.choose(domain?.phase === 'choose' ? DOMAIN_PICKS() : null); }
    touch.state({ air: !walker.grounded && !duel, blue: Boolean(spells) && SPELLS[spells.selected]?.key === 'limitless' && / \d+ m /.test(spells.limitless), reset: Boolean(spells) && !duel && MODE === 'dummy', quiet: quietNow });
  }
  if (lockon && !paused) lockon.frame(dt, inp, third && Boolean(me) && !free, Boolean(mahoraga?.locked || lize?.locked || king?.locked || briar?.locked || carmilla?.locked || giant?.locked), THROWN_EYE ? thrownEye : null);
  walker.update(dt * (cleave?.pace ?? 1) * (book?.pace ?? 1), inp);
  if (spells && !duel) gustOn(dt * (cleave?.pace ?? 1) * (book?.pace ?? 1), inp);
  // (the title's eye: behind your own wizard and to his left, a little above his shoulder, swaying slowly. It looks
  // along the way he faces and a little to the left of it, so that he stands large in the right of the view with
  // his rival beyond him, and the menu has the left.)
  if (titled && duel) {
    titleT += dt;
    const a = duel.you.feet, b = duel.foe.feet, far = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = (b.x - a.x) / far, dz = (b.z - a.z) / far, lx = dz, lz = -dx;
    const back = 4.3 + 0.35 * Math.sin(titleT * 0.05), side = 2.5 + 0.45 * Math.sin(titleT * 0.071 + 1), ex = a.x - dx * back + lx * side, ez = a.z - dz * back + lz * side;
    titleEye.position.set(ex, Math.max(world.ground(ex, ez) + 0.9, a.y + 1.75 + 0.12 * Math.sin(titleT * 0.09)), ez);
    titleEye.target.set(a.x + dx * 10 + lx * 4.2, a.y + 1.45, a.z + dz * 10 + lz * 4.2);
  }
  if (free) { camera.position.copy(free.position); camera.lookAt(free.target); } else walker.look(camera);
  eyeAt.position.copy(walker.feet).setY(walker.feet.y + 1.66);
  // (from behind your own wizard: back along the way you look, a little over his right shoulder, never under the ground)
  if (third && me && !free) {
    // (in a dash the eye is left behind a moment and comes after, so that he is seen to go)
    const keep = duel?.follow ?? (hop.since > 0.6 ? 0 : 10 + 35 * (hop.since / 0.6));
    // (taken elsewhere in one frame by a boss (Carmilla's carry to her Court): the eye goes with them, it does not trail after them as after a dash)
    if ((carmilla?.taken ?? 0) !== eyeCut) { eyeCut = carmilla?.taken ?? 0; anchor.copy(camera.position); }
    if (keep > 0) camera.position.copy(anchor.lerp(camera.position, 1 - Math.exp(-dt * keep))); else anchor.copy(camera.position);
    camera.updateMatrixWorld(true);
    // (held on a foe it stands further back, and over whichever shoulder keeps the foe clear of him)
    camera.position.addScaledVector(behind.setFromMatrixColumn(camera.matrixWorld, 2), lockon?.back ?? 3.3).addScaledVector(behind.setFromMatrixColumn(camera.matrixWorld, 0), lockon?.lat ?? 0.62);
    // (thrown: held below them, as far as they have gone up and the eye has not followed; but never down into the grass for it)
    const sink = THROWN_EYE ? thrownSink() : 0, eyeG = world.ground(camera.position.x, camera.position.z), eyeY = camera.position.y + (lockon?.up ?? 0.22);
    camera.position.y = Math.max(eyeY - sink, Math.min(eyeY, eyeG + THROWN_FLOOR), eyeG + 0.35);
  }
  // (the giant: the eye is taken back and up behind him, so that he, they and what he strikes are all in it)
  // (and Mahoraga's summoning, the same way: the eye taken out to where he rises)
  const wideView = free ? null : [giant?.view, zenith?.view, mahoraga?.view, lize?.view, king?.view, briar?.view, carmilla?.view].reduce((m, v) => (v && v.k > (m?.k ?? 0) ? v : m), null);
  const wide = wideView ? wideView.k : 0;
  if (wide > 0) { camera.updateMatrixWorld(true); wideQ.setFromRotationMatrix(wideM.lookAt(wideView.eye, wideView.target, camera.up)); camera.position.lerp(wideView.eye, wide); camera.quaternion.slerp(wideQ, wide); }
  // The eye is never under the ground, nor inside what is built, nor is either between it and what it is looking at
  // (whoever plays, seen from behind; whatever a boss has taken it to look at; what a film looks at). It comes in
  // toward that instead: at once when something comes between, and goes out again at its ease when the way is clear.
  {
    // (a picture taken as a film takes it has chosen its own place, clear of what is built, and is not brought in: brought in past what the Shrine
    // throws about, it was up against the face of whoever it looked at)
    const focus = wide > 0.5 ? (wideView.loose ? null : wideView.target) : free ? free.target : third && me ? eyeAt.position : null;
    seeNear = false;
    if (focus) {
      seeWay.copy(camera.position).sub(focus); const far = seeWay.length();
      if (far > 0.3) {
        seeWay.divideScalar(far);
        let clear = far;
        // (the ground: the first place along the way that is under it)
        const n = Math.min(72, Math.ceil(far / 0.4));
        for (let i = 1; i <= n; i++) { const t = (far * i) / n, x = focus.x + seeWay.x * t, z = focus.z + seeWay.z * t; if (focus.y + seeWay.y * t < world.ground(x, z) + 0.3) { clear = (far * (i - 1)) / n; break; } }
        // (what is built)
        if (ruin && clear > 0.3) { const h = ruin.ray(focus, seeWay, clear); if (h !== null) clear = Math.min(clear, Math.max(0, h - 0.4)); }
        // (and not hard up against something beside the way, either: in again, a little at a time, until it is clear of it)
        if (ruin) for (let i = 0; i < 6 && clear > 0.4 && ruin.touches(behind.copy(focus).addScaledVector(seeWay, clear), 0.3); i++) clear *= 0.8;
        const want = clear / far;
        seeK = want < seeK ? want : Math.min(want, seeK + dt * 1.6);
        if (seeK < 0.999) camera.position.copy(focus).addScaledVector(seeWay, Math.max(0.4, far * seeK));
        seeNear = third && wide < 0.03 && !free && far * seeK < 1.15;
      }
      const g = world.ground(camera.position.x, camera.position.z) + 0.3; if (camera.position.y < g) camera.position.y = g;
    } else seeK = 1;
  }
  // (and shakes the eye)
  if ((zenith?.shake ?? 0) + (doom?.shake ?? 0) + (rival?.doom?.shake ?? 0) + (rival?.zenith?.shake ?? 0) * 0.6 + blast.shake + hole.shake + twister.shake + (duel?.shake ?? 0) + (cleave?.shake ?? 0) + (giant?.shake ?? 0) + (purple?.shake ?? 0) + (domain?.shake ?? 0) + (golem?.shake ?? 0) + (rival?.shake ?? 0) + (zoltraak?.shake ?? 0) + (grid?.shake ?? 0) + (gojo?.shake ?? 0) + (earth?.shake ?? 0) + (melee?.shake ?? 0) + (sky?.shake ?? 0) + (time?.shake ?? 0) + (guardian?.shake ?? 0) + (blueMoon?.shake ?? 0) + (mahoraga?.shake ?? 0) + (barrage?.shake ?? 0) + (lize?.shake ?? 0) + (king?.shake ?? 0) + (briar?.shake ?? 0) + (carmilla?.shake ?? 0) > 0.002) { const s = Math.min(SHAKE_MOST, (zenith?.shake ?? 0) + (doom?.shake ?? 0) + (rival?.doom?.shake ?? 0) + (rival?.zenith?.shake ?? 0) * 0.6 + blast.shake + hole.shake + twister.shake * 0.5 + (duel?.shake ?? 0) + (cleave?.shake ?? 0) * 0.8 + (giant?.shake ?? 0) * 0.6 + (purple?.shake ?? 0) * 0.5 + (domain?.shake ?? 0) * 0.6 + (golem?.shake ?? 0) * 0.7 + (rival?.shake ?? 0) * 0.6 + (zoltraak?.shake ?? 0) * 0.7 + (gojo?.shake ?? 0) * 0.8 + (earth?.shake ?? 0) * 0.7 + (melee?.shake ?? 0) * 0.7 + (sky?.shake ?? 0) * 0.7 + (time?.shake ?? 0) + (guardian?.shake ?? 0) + (blueMoon?.shake ?? 0) + (mahoraga?.shake ?? 0) * 0.75 + (barrage?.shake ?? 0) * 0.5 + (lize?.shake ?? 0) * 0.8 + (king?.shake ?? 0) * 0.8 + (briar?.shake ?? 0) + (carmilla?.shake ?? 0) * 0.8); shaking += dt; camera.rotateX(Math.sin(shaking * 61) * Math.sin(shaking * 37 + 1) * 0.03 * s); camera.rotateY(Math.sin(shaking * 53 + 2) * Math.sin(shaking * 29) * 0.03 * s); camera.rotateZ(Math.sin(shaking * 47 + 4) * 0.018 * s); }
  // (and the quake after Thin Ice Breaker tilts the world, and it rocks back)
  if (sky?.tilt) camera.rotateZ(sky.tilt);
  // (and the Cleave's blows)
  if (cleave && (cleave.jolt.x || cleave.jolt.y || cleave.jolt.z)) { camera.rotateX(cleave.jolt.x); camera.rotateY(cleave.jolt.y); camera.rotateZ(cleave.jolt.z); }
  camera.updateMatrixWorld(true);
  lockon?.mark(!free && !titled);
  world.update(dt, walker.feet, camera, walker.speed);
  staff?.update(dt, walker, camera, world.sunAt?.(camera.position) ?? 1);
  if (me && !duel) {
    // (the eye come in right behind their head: their own figure is not drawn in its way)
    me.body.visible = (third || wide > 0.03) && !seeNear;
    if (burden) burden.hidden = !me.body.visible;
    if (me.body.visible) {
      // (a spell that is poured is neither gathered nor thrown: his arms are not raised for it)
      const pours = Boolean(SPELLS[spells?.selected ?? 0]?.pour);
      // (and what has been done to them: felled, how hard they were last struck; his body answers it)
      me.drive({ carried: lize?.carried ?? king?.carried ?? briar?.carried ?? carmilla?.carried ?? null, felled: player.felled, struck: player.struck, x: walker.feet.x, y: walker.feet.y, z: walker.feet.z, yaw: walker.yaw, vx: walker.vel.x, vz: walker.vel.z, grounded: walker.grounded, circle: pours ? 0 : spellNow.circle, kick: pours ? 0 : spellNow.kick, dash: hop.t > 0 ? 1 : 0, pour: Boolean(spells?.cast.pour), colour: spellNow.colour, power: spellNow.power });
      me.update(dt * pace, camera);
      if (melee?.on) me.swing?.(melee.anim);
      // (space grabbed: the staff slung, the hand on it)
      else if (sky) { const on = sky.grabbing || sky.charging; me.sheathe?.(on); if (on) me.reach?.(sky.place, sky.k); }
    }
  }
  drill?.update(dt * pace, eyeAt);
  if (!duel) other?.update(dt * pace, camera);
  time.before(dt);
  // (the golem moves its stones before the physics takes its step, so that they push what they meet this frame)
  golem?.update(dt * pace, dt);
  ruin?.update(dt * pace);
  // (what the Cleave cut off the land: hung by the clock on the wall, slid by the world's)
  world.slide?.(dt * pace, dt, fx, ruin?.heave);
  voidHold?.frame(dt * pace, dt);
  rival?.update(dt * pace * (voidHold?.k('rival') ?? 1), dt);
  // (nor is the eye outside a Shrine whoever plays stands in: drawn back from the wall, it went out through it, and
  // saw the dark ball of it from without. It is kept inside, a little way in from the wall)
  if (domain && !free && domain.walled && (domain.phase === 'live' || domain.phase === 'finale')) {
    const C = domain.centre, Rin = domain.radius * 0.95;
    if (Math.hypot(walker.feet.x - C.x, walker.feet.y - C.y, walker.feet.z - C.z) < domain.radius) {
      seeWay.copy(camera.position).sub(C); const d = seeWay.length();
      if (d > Rin) camera.position.copy(C).addScaledVector(seeWay, Rin / d);
    }
  }
  entities.update(dt * pace, dt);
  barrage?.update(dt);
  // (the Shrine standing, its quick cuts all through it: Mahoraga in it is taken to pieces, and put together, again and again)
  if (mahoraga && domain?.phase === 'live' && domain.storm) mahoraga.shrine(domain.centre, domain.radius);
  // (to its very end: the quick one stands only a few seconds, and its last moments are his walk's too)
  if (mahoraga && (domain?.phase === 'live' || domain?.phase === 'finale') && (domain.storm || domain.kind === 'classic')) mahoraga.domainAt(domain.centre, domain.radius);
  // (Limitless's Blue held, and the two made one standing: where, and how great, for what they do to his body)
  if (mahoraga && gojo) { if (gojo.blueOpen && gojo.blueK > 0) mahoraga.blueAt(gojo.blueAt, gojo.blueK); if (gojo.hollow.phase === 'bloom') mahoraga.erasing(gojo.hollow.centre, gojo.hollow.radius); }
  // (he walks through it: its cuts in the air are drawn faint for as long, so that he is what is looked at)
  if (domain && (mahoraga?.marching ?? 0) > 0) domain.faint = mahoraga.marching;
  film(((mahoraga?.marching ?? 0) > 0.04 || Boolean(carmilla?.filmed)) && !paused);
  // (the wild one held in the Unlimited Void is given no time; theirs is never held)
  if (mahoraga && voidHold?.k('mahoraga') === 0) { mahoraga.wild.update(0, dt); mahoraga.ally.update(dt * pace, dt); } else mahoraga?.update(dt * pace, dt);
  burden?.update(dt * pace, dt);
  if (lize && domain?.phase === 'live' && domain.storm) lize.shrine(domain.centre, domain.radius);
  lize?.update(dt * pace * (voidHold?.k('lize') ?? 1), dt);
  if (king && domain?.phase === 'live' && domain.storm) king.shrine(domain.centre, domain.radius);
  king?.update(dt * pace * (voidHold?.k('king') ?? 1), dt);
  if (briar && domain?.phase === 'live' && domain.storm) briar.shrine(domain.centre, domain.radius);
  briar?.update(dt * pace * (voidHold?.k('briar') ?? 1), dt);
  if (carmilla && domain?.phase === 'live' && domain.storm) carmilla.shrine(domain.centre, domain.radius);
  carmilla?.update(dt * pace * (voidHold?.k('carmilla') ?? 1), dt);
  voidHold?.after();
  lifeShow?.(dt); barsStack?.(dt);
  sigils.update(dt); impact.update(dt);
  if (melee && spells) melee.update(dt * pace, dt, spells.buttons.down, spells.buttons.alt);
  if (spells) { const c = spells.cools; spellsBar.cools?.(c); if (touch?.on) touch.cools(c); }
  // (the stand's stop is Time's own, and waits with it)
  if (spells && guardian) standBar.cools?.([[0, 1], [0, 1], spells.wait('time')]);
  // (Mahoraga in hand: what he is now, at your side or the ritual, and how to change it)
  if (spells) { spellsBar.also?.(spells.ally, padAllyKey()); spellsBar.also2?.(spells.shared, padBurdenKey()); spellsBar.lit?.(BURDEN_AT, Boolean(burden?.on)); const mh = mahoraga && SPELLS[spells.selected]?.key === 'mahoraga'; spellsBar.rename?.(mh ? mahoraga.label : SPELLS[spells.selected]?.name ?? ''); spellsBar.tip?.(mh ? mahoraga.tip : SPELLS[spells.selected]?.key === 'burden' && burden ? burden.tip(spells.wait('ward')[0]) : SPELLS[spells.selected]?.key === 'barrier' && barrier ? barrier.tip(spells.wait('sphere')[0]) : SPELLS[spells.selected]?.key === 'limitless' ? spells.limitless : SPELLS[spells.selected]?.key === 'domain' && domain?.cosmos?.phase === 'live' ? domain.cosmos.hudTip : SPELLS[spells.selected]?.key === 'sky' && sky ? (sky.grabbing ? 'Turn away to pull it tight \u00b7 release to throw \u00b7 what flies near you is caught' : sky.charging ? 'Release to strike' : padSkyTip()) : ''); }
  { const le = document.getElementById('life'); if (le) le.style.visibility = begun ? 'visible' : 'hidden'; }
  if (life) { life.update(dt); life.rivalHere = rival.present || (life.isDown('rival') && !life.lasting); }
  versusFrame(dt);
  if (spells) spells.alt = inp.strafe;
  foeFrame(dt, dt * pace);
  oldSpells(dt * pace);
  rivalAlly(dt, dt * pace);
  if (spells) spells.update(dt * pace, dt); else { blast.update(dt * pace, dt, camera.position); hole.update(dt * pace, dt, camera.position); twister.update(dt * pace, dt, camera.position); }
  fire.step(dt * pace, camera.position);
  // (what the Cleave's blast throws is not slowed by the Cleave's own slowing of the world: by everything else, it is)
  { const cp = cleave?.pace ?? 1; fx.update(dt * pace - time.went, cp > 0.02 ? (dt * pace) / cp - time.went : dt * pace - time.went); }
  time.after(dt * pace);
  duel?.update(dt * pace);
  if (spellNow.kick > 1.05 && kickPrev <= 1.05) buzz(0.38, 0.25, 90);
  kickPrev = spellNow.kick;
  if (duel) { const dh = duel.game.hurt; if (dh > hurtPrev + 0.35) buzz(0.65, 0.35, 130); hurtPrev = dh; }
  sound?.update(dt, { blast, hole, twister, time, ruin, camera, fire, cast: duel ? duel.cast : spells?.cast, theirs: duel?.theirs, world, walker, gather: blueMoon, mahoraga });
  // (the rim of the spell in hand fills as it is gathered, and stands full while it is poured or held open)
  if (spells) { const c = spells.cast; spellsBar.charge(time.phase !== 'idle' ? time.remains : zenith?.heat > 0 ? zenith.heat : doom?.heat > 0 ? doom.heat : c.holding ? c.charge : blast.charge > 0 ? blast.charge : cleave?.charge > 0 ? cleave.charge : giant?.charge > 0 ? giant.charge : purple?.charge > 0 ? purple.charge : domain?.charge > 0 ? domain.charge : mahoraga?.charge > 0 ? mahoraga.charge : lize?.charge > 0 ? lize.charge : king?.charge > 0 ? king.charge : briar?.charge > 0 ? briar.charge : carmilla?.charge > 0 ? carmilla.charge : c.pour || hole.phase === 'open' || twister.phase === 'gather' || twister.phase === 'live' ? 1 : 0); }
  // (the day goes dark red for a blast being gathered, and violet for a singularity)
  // (and the grey of a storm for a whirlwind)
  // (and the cold silver of stopped time, gold while it is wound back)
  post.doomWarm = time.dark > Math.max(twister.dark, hole.dark, blast.dark) ? 1 : 0;
  const doomDark = Math.max(doom?.dark ?? 0, rival?.doom?.dark ?? 0);
  if (doomDark > Math.max(time.dark, twister.dark, hole.dark, blast.dark, mahoraga?.dark ?? 0, 0.01)) { post.doom = doomDark; post.doomTint(0.62, 0.03, 0.02, 0.2); }
  // (not while Limitless makes the day darker than he does: his own dusk stands the whole fight through, and it took the place of Red's dark and of the two made one's)
  else if (mahoraga && mahoraga.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark, gojo?.dark ?? 0)) { post.doom = mahoraga.dark; const c = mahoraga.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (purple && purple.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark)) { post.doom = purple.dark; post.doomTint(0.2, 0.05, 0.42, 0.3); }
  // (the Shrine: the world goes out before it, and is dark under it)
  else if (domain && (domain.black > 0 || domain.dark > Math.max(time.dark, twister.dark, hole.dark, blast.dark))) { const b = domain.black; post.doomWarm = 0; post.doom = Math.max(domain.dark, 0.985 * b); post.doomTint(0.5 * (1 - b), 0.03 * (1 - b), 0.035 * (1 - b), 0.14 * (1 - b)); }
  // (Lize's Vigil: the day dim and red under it, all but out in the hush before it)
  else if (Math.max(lize?.vigil?.dark ?? 0, lize?.dark ?? 0) > Math.max(time.dark, twister.dark, hole.dark, blast.dark, 0.01)) { const d = Math.max(lize.vigil?.dark ?? 0, lize.dark ?? 0); post.doom = d; post.doomTint(0.46, 0.035, 0.03, 0.15); }
  // (the king's sky full of seals, and his Parting: the day gone to a lapis dusk; his kingdom: gone to gold)
  else if ((king?.dark ?? 0) > Math.max(time.dark, twister.dark, hole.dark, blast.dark, 0.01)) { post.doom = king.dark; const c = king.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  // (the Penitent's Thicket: the day gone to the dark of a rose)
  else if ((briar?.dark ?? 0) > Math.max(time.dark, twister.dark, hole.dark, blast.dark, 0.01)) { post.doom = briar.dark; const c = briar.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  // (Carmilla's Court coming, and her Masquerade: the day gone to a night with wine in it)
  else if ((carmilla?.dark ?? 0) > Math.max(time.dark, twister.dark, hole.dark, blast.dark, 0.01)) { post.doom = carmilla.dark; const c = carmilla.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (time.dark > Math.max(twister.dark, hole.dark, blast.dark)) { post.doom = time.dark; const c = time.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (twister.dark > hole.dark && twister.dark > blast.dark) { post.doom = twister.dark; post.doomTint(0.2 + 0.3 * twister.fire, 0.25 - 0.08 * twister.fire, 0.34 - 0.24 * twister.fire, 0.3); }
  else if (Math.max(domain?.dark ?? 0, rival?.domain.dark ?? 0) > Math.max(hole.dark, blast.dark)) { post.doom = Math.max(domain?.dark ?? 0, rival?.domain.dark ?? 0); post.doomTint(0.42, 0.02, 0.03, 0.12); }
  // (and a deep blue for Blue, while it gathers)
  else if ((gojo?.dark ?? 0) > Math.max(hole.dark, blast.dark, 0.01)) { post.doom = gojo.dark; post.doomWarm = gojo.keepsWarm; const c = gojo.tint; post.doomTint(c[0], c[1], c[2], c[3]); }
  else if (blueMoon && blueMoon.dark > Math.max(hole.dark, blast.dark)) { post.doom = blueMoon.dark; post.doomTint(0.1, 0.17, 0.36, 0.5); }
  else if (hole.dark > blast.dark) { post.doom = hole.dark; const g = hole.gone; post.doomTint(0.07 * (1 - g), 0.035 * (1 - g), 0.3 * (1 - 0.9 * g), 0.22 * (1 - g)); } else { post.doom = blast.dark; post.doomTint(0.5, 0.06, 0.05); }
  // (the great Zoltraak's instant, theirs or the rival's, is ink too)
  const zInk = zoltraak?.ink || rival?.zoltraak.ink || 0, zAt = zoltraak?.ink ? zoltraak.struck : rival?.zoltraak.struck;
  post.neg = Math.max(rival?.neg ?? 0, time.neg ?? 0, guardian?.neg ?? 0, king?.neg ?? 0);
  post.sunDim = 1 - Math.max(domain?.grade ?? 0, Math.min(1, Math.max(lize?.vigil?.dark ?? 0, lize?.dark ?? 0, (king?.dark ?? 0) * 0.5, (briar?.dark ?? 0) * 0.5, (carmilla?.dark ?? 0) * 0.5) * 1.6));
  // (the Unlimited Void and Astral Firmament drain nothing through `post.shrine`: the figures keep their colours)
  post.shrine?.(camera, domain && domain.grade > 0.003 && domain.kind !== 'void' && domain.kind !== 'cosmos' ? { k: domain.grade, C: domain.centre, R: domain.radius, wet: domain.wet, now: domain.clock } : null);
  if (domain) chant?.drive(domain, sound ? sound.quiet : true, dt);
  // (a boss's own track plays from the first frame of his fight to the end of it, a domain of his or the Shrine's notwithstanding; the page's own clock, never the slowed one)
  // (a boss's music is his from his coming, the showing of him, and through his fight: `coming`)
  if (bossMusic) bossMusic.drive(coming(mahoraga?.wild?.phase) ? 'mahoraga' : coming(lize?.phase) ? 'lize' : coming(king?.phase) ? 'king' : coming(briar?.phase) ? 'briar' : coming(carmilla?.phase) ? 'carmilla' : null, sound ? sound.quiet : true, domain?.phase === 'rise' || domain?.phase === 'live' || domain?.phase === 'finale');
  // (the last held drawing is let go while the chart is written, before the stars come down)
  const bossFrame = domain?.kind === 'cosmos' ? null : lize?.frame ?? king?.frame ?? briar?.frame ?? carmilla?.frame ?? null;
  post.pyre(camera, bossFrame, dt);
  post.inkWho(camera, entities.list, rival?.present ? rival.feet : null);
  post.drain(camera, mahoraga?.drain ?? 0, mahoraga?.drainAt ?? null, dt);
  const inkBy = blast.ink !== 0 ? 'blast' : domain?.ink ? 'domain' : mahoraga?.ink ? 'mahoraga' : blueMoon && blueMoon.ink !== 0 ? 'blue' : gojo?.ink ? 'gojo' : rival?.gojo.ink ? 'gojo' : cleave?.phase === 'strike' && cleave.post.mode > 0 ? 'cleave' : impact.ink ? 'impact' : zInk !== 0 ? 'zoltraak' : time.ink ? 'time' : null;
  inkFrames(inkBy, inkBy === 'time' ? time.ink : inkBy === 'domain' ? domain.ink : 1, dt); post.wave = time.wave; post.rewind = Math.max(time.streak, mahoraga?.blur ?? 0); post.white = Math.max(blast.white, blueMoon?.white ?? 0, zenith?.white ?? 0, doom?.white ?? 0, rival?.doom?.white ?? 0, rival?.zenith?.white ?? 0, hole.white, twister.white, time.white, duel?.white ?? 0, purple?.white ?? 0, domain?.white ?? 0, zoltraak?.white ?? 0, rival?.zoltraak.white ?? 0, gojo?.white ?? 0, rival?.gojo.white ?? 0, rival?.white ?? 0, mahoraga?.white ?? 0, lize?.white ?? 0, king?.white ?? 0, briar?.white ?? 0, carmilla?.white ?? 0); const sunNow = zenith?.busy ? zenith : rival?.zenith?.busy ? rival.zenith : zenith;
  post.blaze = Math.max(blast.blaze * (1 - 0.88 * time.on), sunNow?.blaze ?? 0);
  if (guardian) letThrowGo();
  if (guardian) { const timeIn = SPELLS[spells?.selected ?? 0]?.key === 'time'; const lk = new THREE.Vector3(); camera.getWorldDirection(lk); guardian.update(dt, { show: timeIn || guardian.standOn || (time && time.phase !== 'idle'), alt: (guardian.standOn ? Boolean(spells?.buttons.alt) : timeIn && Boolean(spells?.alt)) && !paused, down: guardian.standOn && Boolean(spells?.buttons.down) && !paused, cancel: guardian.standOn && Boolean(spells?.buttons.alt) && !paused, feet: walker.feet, look: lk, camera }); }
  if (sky) { sky.update(dt); post.sky(camera, sky.place, sky.radius, sky.power, sky.drag, sky.t, sky.flying ? 1 : 0); post.skyCrack(camera, sky.crackAt, sky.crackR, sky.crackAmt, sky.crackGrow, sky.paneU, sky.paneV, sky.paneSeed); post.skyTo(sky.to.x, sky.to.y, sky.thinSeen, sky.strandCracked); post.skyAcross(camera, sky.place, sky.tipAt, sky.across); post.skyDepth(camera, sky.place, sky.tipAt, sky.crackAt); if (sky.flying) post.skyPath(camera, sky.flightPath, sky.tubeWidths); post.quake(camera, sky.quakeAt, -1, 0); if (sky.focus > 0) post.focus = sky.focus; }
  // (the rival's Sky Manipulation, seen from here: drawn when ours is not)
  if (cloth) { cloth.update(dt * pace, dt, spells?.domain?.kind === 'cloth' ? spells.domain : null); post.cloth(camera, cloth);
    // (the mark in the middle of the view goes where the cursor is, while there is one, and is a ring)
    const cu = cloth.cursor, am = document.getElementById('aim'); if (am) { am.style.transform = cu ? `translate(${(cu.x * innerWidth) / 2}px, ${(-cu.y * innerHeight) / 2}px) scale(3)` : ''; am.style.background = cu ? 'transparent' : ''; am.style.border = cu ? '1px solid rgba(255, 255, 255, 0.9)' : ''; } }
  { const rs = rival?.sky; if (rs && !(sky?.power > 0) && rs.power > 0) { post.sky(camera, rs.place, rs.radius, rs.power, rs.drag, rs.t, rs.flying ? 1 : 0); const h = rs.tipAt.clone().project(camera); post.skyTo(h.x * 0.5 + 0.5, h.y * 0.5 + 0.5, 1, rs.strandCracked); post.skyAcross(camera, rs.place, rs.tipAt, null); post.skyDepth(camera, rs.place, rs.tipAt, rs.crackAt); if (rs.flying) post.skyPath(camera, rs.flightPath, rs.tubeWidths); }
    if (rs && rs.crackAmt > 0 && !(sky?.crackAmt > 0)) post.skyCrack(camera, rs.crackAt, rs.crackR, rs.crackAmt, rs.crackGrow, rs.paneU, rs.paneV, rs.paneSeed); }
  // (Gilgamesh: the place itself broken like glass where a great thing of his is done, when nothing else has broken it)
  { const c = king?.crack; if (c && !(sky?.crackAmt > 0)) post.skyCrack(camera, c.at, c.r, c.amt, c.grow, c.U, c.V, c.seed); else if (!sky) post.skyCrack(camera, blastAt, 1, 0); }
  if (gojo?.ink && blast.ink === 0) post.shock(camera, gojo.struck, 0, 0);
  else if (rival?.gojo.ink && blast.ink === 0) post.shock(camera, rival.gojo.struck, 0, 0);
  else if (impact.ink && blast.ink === 0) post.shock(camera, impact.struck, 0, 0);
  else if (zInk !== 0 && blast.ink === 0) post.shock(camera, zAt, 0, 0);
  else if (sky?.quakeP > 0) post.shock(camera, sky.quakeAt, sky.quakeR, sky.quakeP);
  else if (rival?.sky?.quakeP > 0) post.shock(camera, rival.sky.quakeAt, rival.sky.quakeR, rival.sky.quakeP);
  else if (mahoraga && mahoraga.shockP > 0.02) post.shock(camera, blastAt.copy(mahoraga.centre).setY(mahoraga.centre.y + 1.5), mahoraga.shockR, mahoraga.shockP * 0.7);
  else if ((king?.shockP ?? 0) > 0.02) post.shock(camera, king.shockAt, king.shockR, king.shockP);
  else if ((domain?.shockP ?? 0) > 0) post.shock(camera, domain.shockAt, domain.shockR, domain.shockP);
  else if (guardian?.shockP > 0) post.shock(camera, guardian.shockAt, guardian.shockR, guardian.shockP);
  else if (doom?.shockP > 0) post.shock(camera, doom.shockAt, doom.shockR, doom.shockP);
  else if (sunNow?.shockP > 0) post.shock(camera, sunNow.shockAt, sunNow.shockR, sunNow.shockP);
  else if (rival?.doom?.shockP > 0) post.shock(camera, rival.doom.shockAt, rival.doom.shockR, rival.doom.shockP);
  else if (blueMoon?.shockP > 0) post.shock(camera, blueMoon.shockAt, blueMoon.shockR, blueMoon.shockP);
  else if ((gojo?.shockP ?? 0) > 0) post.shock(camera, gojo.shockAt, gojo.shockR, gojo.shockP);
  else if (time.shockP > 0) post.shock(camera, time.centre, time.shockR, time.shockP);
  else if (hole.shockP > 0) post.shock(camera, hole.centre, hole.shockR, hole.shockP); else post.shock(camera, blastAt.copy(blast.centre).setY(blast.centre.y + 3), blast.shockR, blast.shockP);
  // (the sky bent round Blue's ball as it is crushed; its landing's impact frames; its ball of dust)
  const doomNow = doom && doom.power > 0 ? doom : rival?.doom?.power > 0 ? rival.doom : null;
  if (doomNow && hole.phase === 'idle') post.hole(camera, doomNow.centre, doomNow.radius, doomNow.power, doomNow.blur, doomNow.radius * 4);
  else if ((gojo?.lens ?? 0) > 0.01 && hole.phase === 'idle') post.hole(camera, gojo.blueAt, gojo.lensHole, gojo.lens, gojo.lensPull, 0, gojo.lensR * 3); else if (blueMoon && blueMoon.lens > 0 && hole.phase === 'idle') post.hole(camera, blueMoon.centre, blueMoon.radius * 0.75, blueMoon.lens, blueMoon.lensPull, 0, blueMoon.radius * 3); else post.hole(camera, hole.centre, hole.radius, hole.power, hole.blur, hole.reach * 1.05);
  {
    const cp = blueMoon?.post.on ? blueMoon.post : mahoraga?.post?.on ? mahoraga.post : cleave?.post;
    // (the Shrine's own cuts have none of the Cleave's instant: no frames of it, no ring written round the view. There is enough over the view in a Shrine.)
    if (cp && cp === cleave?.post && cp.red > 0.5) { const m = cp.mode, r = cp.ringPower, w = cp.written; cp.mode = 0; cp.ringPower = 0; cp.written = 0; post.cleave(cp); cp.mode = m; cp.ringPower = r; cp.written = w; }
    else if (cp) post.cleave(cp);
  }
  post.dust?.(camera, sunNow?.dust.on ? sunNow.dust : blueMoon?.dust);
  post.nova?.(sunNow?.nova);
  post.sear?.(camera, sunNow?.sear, air.uniforms.uNow.value);
  // (in stopped time the eye has all the time it wants to get used to a glare: the blaze over the whole view and the closing of the eye for fire ease off)
  post.heat = Math.min(1, fire.glare * 0.85 + (spells?.glare ?? 0) * 0.6) * (1 - 0.6 * time.on);
  if (grade.shadowEvery > 1 && --shadowIn <= 0) { shadowIn = grade.shadowEvery; renderer.shadowMap.needsUpdate = true; }
  world.sendMaps?.(renderer);
  post.render(scene, camera, free || (third && me) || (giant?.view.k ?? 0) > 0.03 || (zenith?.view.k ?? 0) > 0.03 ? null : staff, SUN);
  perf?.end();
}

// (the measuring tools were written for a figure seen from behind: these are the same handles on one seen from within)
const head = new THREE.Vector3();
const lab = window.lab = {
  voidHold,
  telemetry,
  account,
  SPELLS, lockon, life, impact,
  grade, regrade, giant, zenith, doom, burden, rival, golem, grid, THREE, camera, input, post, renderer, scene, timings, world, walker, clock, air, fx, fire, flames, spells, ruin, blast, hole, twister, time, guardian, blueMoon, earth, mahoraga, lize, king, briar, carmilla, entities, book, summoner: player, wizard: other, me, drill, duel, net, set third(v) { third = Boolean(v); }, get third() { return third; }, way: world.way, heightAt: world.ground, ground: world.ground, counts: world.counts,
  player: walker,
  follow: { get yaw() { return walker.yaw; }, set yaw(v) { walker.yaw = v; }, get pitch() { return walker.pitch; }, set pitch(v) { walker.pitch = v; }, want: 0, distance: 0, pivot: new THREE.Vector3() },
  doll: { man: { bones: { Head: { getWorldPosition: (v) => v.copy(walker.feet).setY(walker.feet.y + 1.66) } } } },
  step(dt = 1 / 60, n = 1) { for (let i = 0; i < n; i++) tick(dt); },
  sound,
  /** One frame, and the sound of it worked out before the next (films with sound). */
  async stepSound(dt = 1 / 60) { tick(dt); await sound.advance(dt); },
  setInput(fn) { input.override = fn; },
  /** Puts them at (x, z), facing (fx, fz). */
  teleport(x, z, fx, fz) { walker.place(x, z, Math.atan2(fx - x, fz - z)); tick(1 / 60); },
  /** A fixed view for stills: eye and what it looks at. Call with nothing to see through their eyes again. */
  view(eye, target) { free = eye ? { position: new THREE.Vector3(...eye), target: new THREE.Vector3(...target) } : null; },
};
void head;

say('Letting the light in');
await turn();
if (!capture) await post.compile(scene, camera, staff);
lap('shaders');
// The first frames are drawn before Patch is told the demo is ready, and each is waited for: the card builds a
// good deal the first time it draws a thing, after JavaScript has gone on, and that must not land after ready.
function gpuDone() {
  const gl = renderer.getContext(), sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  return new Promise((resolve) => {
    const poll = () => {
      if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) return void setTimeout(poll, 4);
      gl.deleteSync(sync);
      resolve();
    };
    poll();
  });
}
// Everything magic draws is drawn in these frames too, small, a few metres ahead and gone again at once: a card
// builds a thing the first time it is really drawn, and that must not be the first time a spell is cast.
const ahead = new THREE.Vector3();
function warmMagic() {
  camera.getWorldDirection(ahead).multiplyScalar(7).add(camera.position);
  for (let kind = 0; kind <= 7; kind++) fx.spawn({ kind, x: ahead.x + (kind - 3) * 0.2, y: ahead.y, z: ahead.z, vx: 0.1, life: 0.04, size: 0.05, alpha: 0.03 });
  flames.extra = [ahead.x, world.ground(ahead.x, ahead.z), ahead.z];
  beam.warm(ahead.clone().setY(ahead.y - 0.6), ahead);
  blast.warm(ahead.clone().setY(world.ground(ahead.x, ahead.z)));
  hole.warm(ahead.clone());
  twister.warm(ahead.clone().setY(world.ground(ahead.x, ahead.z)));
  time.warm();
  blueMoon?.warm?.(ahead.clone());
  gojo?.warm?.(ahead.clone());
  purple?.warm?.(ahead.clone());
  world.warm?.(true);
}
// And everything else that is drawn at all: in these frames each drawing of the world draws, once, every thing in it
// that would not be drawn now (hidden, out of the view, or with none of its instances yet): a spell's circle, the
// Cleave's line, a pillar of earth, the stand's dial. The card's driver builds what it needs for a thing only when it
// is first really drawn (ANGLE, on Direct3D), and that took a tenth of a second or more the first time each was
// cast. All is put back as it was after each drawing; nothing here is seen (the page is still covered).
const render0 = renderer.render.bind(renderer);
let warmAll = false;
renderer.render = (s, c) => {
  if (!warmAll || s !== scene) return render0(s, c);
  const was = [];
  s.traverse((o) => {
    if (!o.visible) { was.push([o, 'visible', false]); o.visible = true; }
    if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { was.push([o, 'frustumCulled', true]); o.frustumCulled = false; }
    const g = o.geometry;
    if (g?.isInstancedBufferGeometry && g.instanceCount === 0) { was.push([g, 'instanceCount', 0]); g.instanceCount = 1; }
    if (o.isInstancedMesh && o.count === 0) { was.push([o, 'count', 0]); o.count = 1; }
  });
  try { return render0(s, c); } finally { for (let i = was.length - 1; i >= 0; i--) { const [o, k, v] = was[i]; o[k] = v; } }
};
timings.warm = [];
for (let i = 0; i < (capture ? 3 : 6); i++) {
  const t = performance.now();
  if (i > 0) warmMagic();
  warmAll = i === 1 || i === 2;
  tick(1 / 60);
  warmAll = false;
  if (!capture) { await gpuDone(); say('Letting the light in'); await turn(); }
  timings.warm.push(Math.round(performance.now() - t));
}
world.warm?.(false);
renderer.render = render0;
lap('first frames');
findGrade();
lap('its measure');

let last = performance.now();
function run() {
  last = performance.now();
  // (every frame also looks at the window's size itself, in case a resize was ever missed)
  const going = shown && (begun || titled) && !paused && !capture;
  // (stopped with a menu over it, sound goes on: the menu has sounds of its own, and the world is turned down under it)
  if (sound && !capture) { if (going || (menuUp && shown)) sound.wake(); else sound.sleep(); }
  renderer.setAnimationLoop(going ? () => { if (innerWidth !== fitW || innerHeight !== fitH) fitView(); const now = performance.now(); autoGrade(now - last); sayGrade(now); sayNudge(now); tick((now - last) / 1000); last = now; } : null);
}
fitView();
loaded = true;
run();
const hint = document.getElementById('hint');
if (capture) hint?.remove();
if (sound && capture) await sound.ready;
if (!capture) {
  // Stopped: when the window is left, when the mouse is let go (Esc is Patch's, and lets it go), on P, or on a pad's
  // Start. Never while Patch tests it: its window cannot hold the mouse.
  const pauseEl = document.getElementById('pause'), resume = document.getElementById('resume'), begin = document.getElementById('begin');
  const dom = renderer.domElement;
  let byPad = false, locked = false, device = 'keys';
  // (the mouse taken for looking: never on a phone, where there is none, and where asking puts a notice over the game)
  const lockMouse = () => { if (device !== 'touch') dom.requestPointerLock?.()?.catch?.(() => {}); };
  // what they are told follows what they last used: a pad left plugged in changes nothing for someone on the keys
  // (and a pad is shown as the kind it is: a PlayStation pad's shapes, or another's letters; `SET.pad` can say which)
  let padKind = 'xbox', waitPadRelease = false;
  const kind = () => (SET.pad === 'ps' || SET.pad === 'xbox' || SET.pad === 'switch' ? SET.pad : padKind);
  const G = (b) => glyph(kind(), b), dot = ' &middot; ';
  const DOMAIN_BTNS = ['south', 'east', 'west', 'north', 'l1'];
  isPadDevice = () => device === 'pad';
  const thumbs = () => device === 'touch' && !padNow();
  padAllyKey = () => (device === 'pad' ? '←' : binds.shortLabel('ally'));
  padBurdenKey = () => (device === 'pad' ? '→' : binds.shortLabel('burden'));
  padSkyTip = () => (device === 'pad' ? 'Hold trigger: grab the sky \u00b7 Left trigger: Thin Ice Breaker' : 'Hold: grab the sky \u00b7 Right button: Thin Ice Breaker');
  padTipHtml = () => (device === 'pad' ? `<span>Hold</span> ${G('r2')}${dot}<span>sweep</span> ${G('rs')}${dot}${G('l2')} <span>cancels</span>` : 'Drag to cut');
  padDomainTipHtml = () => `${Object.values(DOMAINS).filter((d) => (domain?.void || d.kind !== 'void') && (domain?.cosmos || d.kind !== 'cosmos')).map((d, i) => `${G(DOMAIN_BTNS[i] ?? 'south')} <span>${d.name}</span>`).join(' &nbsp; ')} &nbsp; ${G('dud')} <span>resize</span>`;
  const keyCap = (id, pill = false) => {
    const { text, translatable } = binds.labelInfo(binds.get(id));
    return pill ? `<span class="pb pill" data-keep>${escapeKeyLabel(binds.shortLabel(id))}</span>`
      : `<span${translatable ? '' : ' data-keep'}>${escapeKeyLabel(text)}</span>`;
  };
  const keysTold = () => {
    const move = ['forward', 'left', 'back', 'right'].map((id) => keyCap(id)).join(' ');
    const common = `${keyCap('view')} <span>changes the view</span>${dot}${keyCap('pause')} <span>pauses</span>${dot}${keyCap('hint')} <span>hides this</span>`;
    if (duel) return `${move} <span>moves</span>${dot}${keyCap('jump')} <span>jumps, again in the air</span>${dot}${keyCap('dash')} <span>dashes</span><br>${keyCap('cast')} <span>throws fire, hold for more</span>${dot}${keyCap('altCast')} <span>wards</span>${dot}F raises a wall${dot}Q or the wheel sets an explosion${dot}hold E for frost${dev ? dot + 'T calms or stills the rival' : ''}${dot}${common}${dev ? '<br>5 6 7 8 9 0 change the rules' : ''}`;
    return `${move} <span>moves</span>${dot}${keyCap('dash')} <span>dashes, hold to sprint</span>${dot}${keyCap('jump')} <span>jumps</span>${dot}${keyCap('cast')} <span>casts, hold for more</span>${dot}${keyCap('lock')} <span>locks on an enemy</span><br><span>Use the wheel to change spells</span>${dot}${common}`;
  };
  const padTold = () => (duel
    ? `${G('ls')} moves${dot}${G('rs')} aims${dot}${G('south')} jumps, again in the air${dot}${G('r2')} dashes, upward with ${G('south')}<br>${G('r1')} tapped is lightning, held is fire${dot}${G('l2')} wards${dot}${G('west')} raises a wall${dot}${G('north')} sets an explosion${dot}hold ${G('l1')} for frost<br>${G('r3')} changes the view${dot}${G('start')} pauses`
    : `${G('ls')} moves${dot}${G('rs')} looks${dot}${G('r2')} casts, hold for more${dot}${G('l2')} alt cast${dot}${G('l1')} ${G('r1')} change spell<br>${G('south')} jump / hold to fly${dot}${G('east')} dashes${dot}${G('north')} dive${dot}${G('l3')} sprint${dot}${G('west')} spellbook${dot}${G('r3')} locks on enemy${dot}${G('select')} view / hold reset${dot}${G('start')} pauses`);
  let shownAs = '';
  const showDevice = (refresh = false) => {
    const as = device === 'pad' ? kind() : device === 'touch' ? 'touch' : 'keys', byHand = as === 'keys' || as === 'touch';
    if (!refresh && as === shownAs) return;
    shownAs = as;
    cutTipLast = '';
    hint.innerHTML = byHand ? keysTold() : padTold();
    if (resetTip) { resetTip.querySelector('.k').innerHTML = byHand ? keyCap('reset', true) : G('select'); resetTip.querySelector('.w').textContent = byHand ? 'Reset' : 'Hold to reset'; }
    const bookTip = document.querySelector('#book-tip .k');
    if (bookTip) bookTip.innerHTML = byHand ? keyCap('book', true) : G('west');
    book?.told(device === 'pad' ? 'pad' : 'keys', ...(as === 'touch' ? BOOK_TOLD.touch : device === 'pad' ? BOOK_TOLD.pad(G) : BOOK_TOLD.keys));
    spellsBar?.shoulders?.(device === 'pad' ? G('l1') : '', device === 'pad' ? G('r1') : '');
    spellsBar?.does?.(as === 'touch' ? (i) => TOUCH_DOES[SPELLS[i]?.key] ?? null : null);
    if (spells) { spellsBar.also?.(spells.ally, padAllyKey()); spellsBar.also2?.(spells.shared, padBurdenKey()); }
    resume.textContent = as === 'touch' ? 'Tap to carry on' : as === 'keys' ? 'Click to carry on' : 'Press Start to carry on';
    if (as === 'touch' && begin && !begun) begin.textContent = 'Tap to begin';
    if (cutTip) cutTip.innerHTML = domain?.phase === 'choose' && isPadDevice() ? padDomainTipHtml() : padTipHtml();
    if (duel) duel.device = byHand ? 'keys' : as;
    menu?.foot(as === 'touch' ? '' : as === 'keys' ? `Arrows move${dot}Enter chooses${dot}Esc goes back` : `${G('dpad')} moves${dot}${G('south')} chooses${dot}${G('east')} goes back`);
    if (menu?.shown) menu.draw();
    told();
  };
  // (a phone left for keys or a pad: whatever a thumb was holding is let go)
  const useDevice = (d) => {
    if (d !== device) {
      if (device === 'touch') { spells?.release(); padCast = false; }
      device = d; setLastDevice(d); telemetry.device(d); touch?.use(d === 'touch'); if (lockon) lockon.auto = d === 'touch';
      rumbleEnabled = !capture && !testing && device === 'pad' && SET.rumble !== false;
    }
    showDevice();
  };
  // (never while another player is being fought: their page goes on, and so must this)
  // (stopped, the menu is over it: to carry on, to see the controls, to change a setting, or to leave)
  let pauseAt = 'pause', unlockBoss = 'lize';
  const NAMES = { lize: 'Sister Lize', king: 'Gilgamesh', briar: 'Brother Ansel', carmilla: 'Carmilla' };
  const nextUp = () => {
    if (!account.isGuest || !won || BOSS !== 'mahoraga' || MODE !== 'boss') return '';
    const d = dayBoss();
    return NAMES[d] && account.bossLocked(d) ? d : 'lize';
  };
  openUnlock = (k) => { unlockBoss = k; pauseAt = 'unlock'; document.exitPointerLock?.(); setPaused(true); };
  const setPaused = (v) => {
    if (!begun || testing || v === paused || (v && net?.playing)) return;
    paused = v;
    if (menu) { menuUp = v; sound?.dull(v); if (v) page(pauseAt); else shut(); pauseAt = 'pause'; } else pauseEl.hidden = !v;
    if (v) { if (document.pointerLockElement === dom) document.exitPointerLock?.(); spells?.release(); padCast = false; touch?.clear(); }
    run();
  };
  // The title: the meadow alive behind the menu, the two wizards standing in the ring, the eye going slowly by.
  // (Where the game is a duel; the sandbox keeps its plain cover for now.)
  const titleOn = Boolean(duel) && !testing, online = Boolean(net?.available);
  const toTitle = (page = 'main') => {
    titled = true; free = titleEye; titleT = 0;
    document.body.classList.add('titled'); document.body.classList.remove('menued'); document.body.classList.toggle('blurred', page !== 'main');
    duel.held = true; duel.again(rulesKey);
    menuUp = true; deaf = true; duel.deaf = true; if (music) music.on = true; menu.show(page); run();
  };
  const fromTitle = () => {
    if (!titled) return;
    titled = false; free = null;
    document.body.classList.remove('titled', 'blurred');
    duel.held = false; menuUp = false; deaf = false; duel.deaf = false; input.clear(); if (music) music.on = false; menu?.hide();
  };
  leaveTitle = fromTitle;
  fightOver = () => { if (!begun || paused || menu?.shown) return; pauseAt = 'after'; document.exitPointerLock?.(); setPaused(true); };
  const start = (pad) => {
    if (begun) return;
    if (titled) { fromTitle(); duel.again(rulesKey); duel.forget(); }
    input.hush = true;
    begun = true; byPad = pad;
    telemetry.playStart({ device, third, mode: duelling ? 'duel' : MODE, boss: BOSS || '', map: PLACE, lang: document.documentElement.lang || 'en' });
    touch?.show(true); if (device === 'touch') touch.full();
    title.classList.add('gone'); setTimeout(() => { if (begun) title.hidden = true; }, 1400);
    if (!pad && !testing) lockMouse();
    setTimeout(() => hint.classList.add('faded'), 12000);
    run();
  };
  // The ways in, and the rest of what the title's menu holds. A duel with a friend (a room of your own, and a link to
  // send them) and a quick match with whoever else is looking are there where another player can be fought (the game
  // is on Patch); practice against the rival the game makes, and the sandbox, are there anywhere.
  const lobby = document.getElementById('lobby'), grab = document.getElementById('grab');
  const WHY = { left: 'Your rival left', lost: 'The connection was lost', room_full: 'That duel is full', room_not_found: 'That duel is over', room_needs_update: 'Reload the page to play' };
  let copied = null, linkCopied = null;
  // (in a game with the mouse let go and no menu up, they are told how to take it up again)
  const told = () => { if (grab) grab.hidden = !(begun && !paused && !locked && !menu?.shown && !testing && device === 'keys'); };
  // (what is kept from one visit to the next)
  // (`vol`, `sfx`, `mus`: how loud, 0 to 1: all of it; of that, what is done and struck; and the music, which at all of
  // its own is `MUSIC_FULL` times what it was made at. He asked for the three, and for the music before the rest as it
  // is first found: « fait un slider sons globaux, sfx et music », « met en réglage par défaut la musique en priorité et
  // les sons un peu moins forts » (2026-12-07). `sound`: none of it at all, the M key's.)
  const MUSIC_FULL = 2;
  const pct = (v) => `${Math.round(Math.max(0, Math.min(1, v)) * 100)}%`;
  const scaleToSlide = (v) => Math.max(0, Math.min(1, (v - 0.65) / 0.75));
  const slideToScale = (s) => Math.round((0.65 + s * 0.75) * 20) / 20;
  const opToSlide = (v) => Math.max(0, Math.min(1, (v - 0.25) / 0.75));
  const slideToOp = (s) => Math.round((0.25 + s * 0.75) * 20) / 20;
  const SET = { sound: true, music: true, vol: 1, sfx: 0.7, mus: 0.8, piece: 'achaidh', menu: 'paper', behind: true, look: 2, pad: 'auto', padLook: 2, padInvert: 0, rumble: true, quality: 'auto', invert3: 0, invert1: 0, touchLook: 2, touchScale: 1, touchOpacity: 1, touchFixed: false };
  const INVERTS = ['off', 'up / down', 'left / right', 'both'];
  const MENUS = [['paper', 'paper'], ['clicks', 'soft clicks'], ['balafon', 'a balafon'], ['off', 'none']];
  try { const kept = JSON.parse(localStorage.getItem('small-magic.settings') ?? '{}'); Object.assign(SET, kept); if (kept.music === false && kept.mus === undefined) SET.mus = 0; SET.music = true; SET.rumble = SET.rumble !== false; for (const k of ['vol', 'sfx', 'mus']) SET[k] = Math.max(0, Math.min(1, Number(SET[k]) || 0)); SET.touchScale = Math.max(0.65, Math.min(1.4, Number(SET.touchScale) || 1)); SET.touchOpacity = Math.max(0.25, Math.min(1, Number(SET.touchOpacity) || 1)); SET.touchFixed = Boolean(SET.touchFixed); } catch {}
  const LOOK = [0.6, 0.8, 1, 1.3, 1.7], LOOKS = ['slow', 'gentle', 'as made', 'quick', 'fast'], look0 = input.sensitivity;
  let qualityWas = null;
  const settle = (cameraView = true) => {
    // (the measure of quality: what Settings says; at `auto` the game finds it for itself, and chosen afresh it begins again from all of it)
    if (!grade.fixed && SET.quality !== qualityWas) {
      const first = qualityWas === null; qualityWas = SET.quality;
      if (GRADES.includes(SET.quality)) { grade.auto = false; regrade(SET.quality); }
      else { grade.auto = true; if (!first) { regrade('high'); findGrade(); } auto.left = 600; auto.frames.length = 0; auto.slow = 0; }
    }
    const none = !SET.sound || SET.vol <= 0;
    quietNow = !SET.sound;
    if (sound) { sound.quiet = none; sound.volume = SET.vol * SET.sfx; }
    if (chant) chant.master = Math.min(1, SET.vol * SET.sfx / 0.7);
    if (music) { music.quiet = none; music.off = SET.mus <= 0; music.volume = SET.vol * SET.mus * MUSIC_FULL; music.piece = SET.piece; }
    if (bossMusic) { bossMusic.quiet = none; bossMusic.off = SET.mus <= 0; bossMusic.volume = SET.vol * SET.mus * MUSIC_FULL; }
    if (cameraView) third = Boolean(SET.behind) && Boolean(me) && !q.has('first');
    input.sensitivity = look0 * (LOOK[SET.look] ?? 1);
    input.padLook = LOOK[SET.padLook ?? 2] ?? 1;
    input.touchLook = LOOK[SET.touchLook ?? 2] ?? 1;
    input.invertOf = () => (third ? SET.invert3 : SET.invert1) | 0;
    input.padInvertOf = () => SET.padInvert | 0;
    touch?.prefs({ scale: SET.touchScale, opacity: SET.touchOpacity, fixed: SET.touchFixed });
    rumbleEnabled = !capture && !testing && device === 'pad' && SET.rumble !== false;
    try { localStorage.setItem('small-magic.settings', JSON.stringify(SET)); } catch { /* nowhere to keep it */ }
  };
  // (what only ?dev can change is as made for everyone else, whatever was kept from a visit with ?dev)
  if (!dev) { SET.menu = 'paper'; SET.look = 2; }
  // The title's music (music.js): on while the title is up, and waiting for the first key or click as all sound must.
  const music = !testing && !q.has('nosound') && !q.has('nomusic') ? createMusic() : null;
  if (music) for (const what of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(what, () => music.wake());
  // The bosses' tracks (music.js): in at the first frame of a fight, out at its end; on only where there is sound to make.
  bossMusic = music && sound && staff && !duelling ? createBossMusic() : null;
  if (bossMusic) for (const what of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(what, () => bossMusic.wake());
  lab.bossMusic = bossMusic;
  lab.music = music;
  if (!testing) settle();
  const BACK = { do: 'back', text: 'Back' };
  const key = (k, what) => `<i>${k}</i><span>${what}</span>`;
  // (Mahoraga brought down is theirs, from one visit to the next: said where the game is stopped, and how he is called)
  const yours = () => (!mahoraga?.tamed ? '' : `<p class="small">${spells?.ally >= 0 ? (device === 'pad' ? `Mahoraga is yours: press ${G('dleft')} and hold ${G('r2')} to call him` : `Mahoraga is yours: press ${escapeKeyLabel(binds.shortLabel('ally'))} and hold to call him`) : 'Mahoraga is yours: he is on one of your keys'}</p>`);
  const inFull = () => Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  const pages = {
    main: () => ({
      text: net?.state.why ? `<p><b>${WHY[net.state.why] ?? 'Could not connect'}</b></p>` : '',
      lines: [
        { do: 'friend', text: 'Play a friend', off: !online },
        { do: 'quick', text: 'Quick match', off: !online },
        dev && { do: 'practise', text: 'Practise' },
        dev && { do: 'rules', text: 'Rules', value: duel.sets[rulesKey].name },
        { do: 'controls', text: 'Controls' },
        { do: 'settings', text: 'Settings' },
        { do: 'credits', text: 'Credits' },
        { do: 'home', text: 'Back to the title' },
      ],
      after: online ? '' : '<p class="small">Duels against other players are played on Patch</p>',
    }),
    friend: () => ({ title: 'Play a friend', text: `<p>Send your friend the link</p>${copied && !copied.copied ? `<p class="link">${copied.link}</p>` : ''}`, lines: [{ do: 'copy', text: copied?.copied ? 'Link copied' : 'Copy link' }, BACK] }),
    // (nobody may be looking just then: the wait can be spent against the game's own rival, and the match begins
    // over it when someone comes)
    quick: () => ({ title: 'Quick match', text: '<p>Looking for a rival</p>', lines: [{ do: 'warmup', text: 'Practise while you wait' }, BACK] }),
    joining: () => ({ title: 'Play a friend', text: '<p>Joining</p>', lines: [BACK] }),
    rules: () => ({ title: 'Rules', text: '<p class="small">Which rules a duel is fought by, while they are being tried</p>', lines: [...Object.entries(duel.sets).map(([k, v]) => ({ do: 'pick', rules: k, text: v.name, on: k === rulesKey })), BACK] }),
    controls: () => device !== 'pad' ? controlsUI.page(!testing && !q.has('nopad') && Boolean(padNow())) : ({
      title: 'Controls',
      text: `<div class="keys">${(duel
        ? [[G('ls'), 'Move'], [G('rs'), 'Aim'], [G('south'), 'Jump, and again in the air'], [G('r2'), `Dash; upward with ${G('south')} held`], [G('l3'), 'Dash down (in air)'], [`${G('r1')} tapped`, 'Lightning'], [`${G('r1')} held`, 'Fire, larger the longer'], [G('l2'), 'Ward'], [G('west'), 'Wall of stone'], [G('north'), 'Explosion'], [`${G('l1')} held`, 'Frost'], [G('r3'), 'Change the view'], [G('start'), 'Pause']]
        : [[G('ls'), 'Move'], [G('rs'), 'Look / Sweep brush / Flick target'], [G('l3'), 'Sprint'], [G('south'), 'Jump; hold to fly'], [G('east'), `Dash; upward with ${G('south')} held`], [G('north'), 'Dash down (in air)'], [G('r2'), 'Cast; hold for more'], [G('l2'), 'Secondary cast / Cancel cleave'], ...(COLOSSUS ? [[`${G('r2')}, with the eleventh spell`, 'The Colossus: hold, then let go']] : []), [`${G('l1')} ${G('r1')}`, 'Change spell'], [`${G('dleft')} ${G('dright')}`, 'Mahoraga (ally) / Shared Burden'], [G('west'), 'Spell book'], [G('r3'), 'Lock on enemy'], [G('select'), 'Change camera view'], [`${G('select')}, held`, 'Reset the meadow'], [G('dud'), 'Limitless Blue distance / Domain size'], [G('start'), 'Pause']]).map(([a, b]) => key(a, b)).join('')}</div>`,
      lines: [{ do: 'keycontrols', text: 'Keyboard & mouse controls' }, BACK],
    }),
    settings: () => ({
      title: 'Settings',
      lines: [
        { do: 'vol', text: 'Volume', slide: SET.sound ? SET.vol : 0, value: SET.sound ? pct(SET.vol) : 'off' },
        { do: 'sfx', text: 'Sound effects', slide: SET.sfx, value: pct(SET.sfx), off: !SET.sound || SET.vol <= 0 },
        dev && { do: 'menus', step: true, text: 'Menu sounds', value: MENUS.find(([k]) => k === SET.menu)?.[1] ?? 'paper', off: !SET.sound },
        music && { do: 'mus', text: 'Music', slide: SET.mus, value: pct(SET.mus), off: !SET.sound || SET.vol <= 0 },
        music && !begun && { do: 'piece', step: true, text: 'Piece', value: music.pieces.find((p) => p.id === SET.piece)?.name ?? '', off: SET.mus <= 0 || !SET.sound || SET.vol <= 0 },
        { do: 'view', step: true, text: 'View', value: SET.behind ? 'from behind him' : 'through his eyes' },
        { do: 'invert3', step: true, text: thumbs() ? 'Invert look (third person)' : 'Invert mouse (third person)', value: INVERTS[SET.invert3 | 0] ?? 'off' },
        { do: 'invert1', step: true, text: thumbs() ? 'Invert look (first person)' : 'Invert mouse (first person)', value: INVERTS[SET.invert1 | 0] ?? 'off' },
        thumbs() && { do: 'touchlook', step: true, text: 'Touch look speed', value: LOOKS[SET.touchLook ?? 2] ?? 'as made' },
        thumbs() && begun && touch && { do: 'touchlayout', text: 'Customize touch controls' },
        thumbs() && { do: 'touchsize', text: 'Touch button size', slide: scaleToSlide(SET.touchScale), value: `${Math.round(SET.touchScale * 100)}%` },
        thumbs() && { do: 'touchop', text: 'Touch button opacity', slide: opToSlide(SET.touchOpacity), value: pct(SET.touchOpacity) },
        thumbs() && { do: 'touchfixed', step: true, text: 'Move stick', value: SET.touchFixed ? 'fixed' : 'floating' },
        { do: 'quality', step: true, text: 'Quality', value: grade.fixed ? grade.name : GRADES.includes(SET.quality) ? SET.quality : `auto (${grade.name})`, off: grade.fixed },
        dev && { do: 'look', step: true, text: 'Looking about', value: LOOKS[SET.look] ?? 'as made' },
        !thumbs() && { do: 'padkind', step: true, text: 'Controller shown as', value: KINDS.find(([k]) => k === SET.pad)?.[1] ?? KINDS[0][1] },
        !thumbs() && { do: 'padlook', step: true, text: 'Controller sensitivity', value: LOOKS[SET.padLook ?? 2] ?? 'as made' },
        !thumbs() && { do: 'padinvert', step: true, text: 'Controller invert', value: INVERTS[SET.padInvert | 0] ?? 'off' },
        !thumbs() && { do: 'rumble', step: true, text: 'Controller vibration', value: SET.rumble !== false ? 'on' : 'off' },
        perf && { do: 'perf', text: 'Performance display', value: thumbs() ? (perf.on ? 'on' : 'off') : `${perf.on ? 'on' : 'off'} (${escapeKeyLabel(binds.shortLabel('perf'))})` },
        // (a faster card unused, or the picture drawn by a processor's own: a page of its own says so, and what is to be done)
        (cards?.unused || cards?.maybe) && { do: 'card', text: 'Graphics card', value: cards.unused ? 'the slower one is in use' : 'built-in' },
        BACK,
      ],
    }),
    // (in a game: stopped, or, against another player, only the mouse let go, for their page goes on)
    pause: () => ({
      title: net?.playing ? '' : 'Paused', esc: 'resume',
      lines: [nudge.shown && account.isGuest && { do: 'patchsignin', text: 'Sign in with Patch', value: 'free · unlock all 5 bosses & cloud saves' }, { do: 'resume', text: 'Resume' }, { do: 'controls', text: 'Controls' }, { do: 'settings', text: 'Settings' }, inFull() && { do: 'unfull', text: 'Exit fullscreen' }, !nudge.shown && account.isGuest && { do: 'patchsignin', text: 'Sign in with Patch', value: 'free · unlock all 5 bosses & cloud saves' }, boards.has(FIGHT) && { do: 'board', text: 'Leaderboard' }, !duel && { do: 'follow', text: 'Follow the development' }, COFFEE && !duel && { do: 'coffee', text: 'Buy me a coffee' }, { do: 'leave', text: net?.playing ? 'Leave the duel' : 'Leave to the title' }],
      after: yours(),
    }),
    unlock: () => ({
      title: NAMES[unlockBoss] ?? '', esc: 'resume',
      text: '<p>Sign in with a free Patch account to fight all five bosses and keep your progress in the cloud.</p>',
      lines: [{ do: 'unlockgo', text: 'Sign in free & fight now' }, { do: 'resume', text: 'Continue as guest' }],
    }),
    // (the board of the one fought: boards.js)
    board: () => boardPage(boards, FIGHT, FIGHT === 'rival' ? 'Rival' : SPELLS.find((x) => x.key === BOSS)?.name ?? '', () => boardDrawn?.()),
    // (a game on Patch opens no other page: where a coffee can be bought is written out, to be copied)
    card: () => ({ title: 'Graphics card', text: cards ? `<p>${cardLine(cards)}.</p><p>${cards.how}.</p>${cards.more ? `<p>${cards.more}.</p>` : ''}` : '', lines: [BACK] }),
    coffee: () => coffeePage(linkCopied),
    follow: () => followPage(linkCopied),
    // (the one chosen on the way in has been fought, and is gone: again, or stay in the place, or leave)
    after: () => ({
      title: 'The fight is over', esc: 'resume', text: wonText(),
      lines: [nextUp() && { do: 'nextboss', text: `Sign in free & fight ${NAMES[nextUp()]} now` }, { do: 'again', text: MODE === 'rival' ? 'Fight the rival again' : `Call ${SPELLS.find((x) => x.key === BOSS)?.name ?? 'him'} again` }, !nextUp() && (account.isGuest || won?.state === 'guest') && { do: 'signin', text: won ? 'Sign in free to save progress & unlock all 5 bosses' : 'Sign in free to unlock all 5 bosses & cloud saves' }, boards.has(FIGHT) && { do: 'board', text: 'Leaderboard' }, { do: 'resume', text: 'Stay here' }, { do: 'leave', text: 'Leave to the title' }],
      after: yours() + (account.isGuest ? '<p class="small">Free Patch account: unlocks Sister Lize, Gilgamesh, Brother Ansel & Carmilla, leaderboards, and cloud saves</p>' : ''),
    }),
    credits: () => ({
      title: 'Credits',
      text: CREDITS,
      lines: [BACK],
    }),
  };
  // Looking for a rival while practising: said on the page, and what it says when one comes.
  let warming = false, seekT = 0;
  const seek = document.getElementById('seek');
  const seekSay = (text, ms = 0) => { if (!seek) return; clearTimeout(seekT); seek.hidden = !text; seek.textContent = text ?? ''; seek.classList.toggle('here', ms > 0); if (ms) seekT = setTimeout(() => { seek.hidden = true; }, ms); };
  const spellsOff = () => { spells?.release(); if (book?.shown) book.drop(); wheelHeld = false; };
  const page = (to) => { document.body.classList.toggle('blurred', to !== 'main' && !net?.playing); document.body.classList.toggle('menued', begun); if (begun) { deaf = true; if (duel) duel.deaf = true; input.clear(); spellsOff(); } menu.show(to); told(); };
  // (the menu taken off a game that goes on: the keys are the wizard's again, and nothing typed meanwhile is cast)
  const shut = () => { menu.hide(); document.body.classList.remove('blurred', 'menued'); deaf = false; input.clear(); input.hush = true; if (duel) { duel.deaf = false; duel.forget(); } told(); };
  // (the way in: this page with nothing chosen)
  const home = () => { const u = new URL(location.href); for (const k of ['sandbox', 'mode', 'boss', 'map', 'duel']) u.searchParams.delete(k); return u.toString(); };
  // Out of a game, back to the title. (The sandbox is a different loading of the page: it is left by loading the other.)
  const leave = () => {
    if (!duel) { telemetry.stay(); telemetry.flush(true, true); location.href = home(); return; }
    if (net?.playing || warming) net.leave();
    warming = false; seekSay(null);
    begun = false; paused = false; menuUp = false; sound?.dull(false); document.exitPointerLock?.();
    if (net) net.state.why = null;
    toTitle('main');
  };
  // (the fight just won, as the page that asks what next says it: its grade, what it was made of, where it stands)
  let boardBack = 'pause';
  const wonText = () => wonSaid(boards, FIGHT, won, () => boardDrawn?.());
  const cycle = (index, size, by) => (Math.max(0, index) + by + size) % size;
  menu = !testing ? createMenu({
    root: lobby, name: `<span class="logo" role="img" aria-label="${NAME}"></span>`, under: duel ? 'a duel of wizards' : 'spells, a rival, and five bosses', pages,
    hear: (what, l) => { if (l?.do !== 'menus') sound?.cue('menu', { set: SET.menu, what: what === 'choose' && ['practise', 'friend', 'quick'].includes(l?.do) ? 'start' : what }); },
    leaving: (from) => { if (from === 'controls') controlsUI.cancel(false); },
    act: (l, _page, to = 1) => {
      const act = l.do;
      if (controlsUI.act(l)) return;
      if (act === 'again') {
        if (foe.started && foe.took > 0) {
          foe.started = false;
          telemetry.fightEnd({ boss: BOSS, outcome: 'quit', time: foe.took, hpDealtPct: Math.round((1 - foe.minLife) * 100), phase2: foe.two, ally: foe.ally });
        }
        telemetry.rematch(FIGHT || MODE);
        if (MODE === 'rival') versusAgain(); else { foe.call = true; foe.met = false; foe.wait = 0; }
        won = null;
      }
      if (act === 'board') { boardBack = menu.page === 'after' ? 'after' : 'pause'; page('board'); return; }
      if (act === 'back' && menu.page === 'board') { page(boardBack); return; }
      if (act === 'patchsignin') { account.signIn(null, nudge.shown ? 'nudge_pause' : 'pause').then(() => menu.draw()); return; }
      if (act === 'nextboss') {
        const next = nextUp();
        if (!next) return;
        account.signIn({ mode: 'boss', boss: next, map: PLACE, post: FIGHT }, 'after_win_next').then(async (ok) => {
          if (!ok || account.bossLocked(next)) { menu.draw(); return; }
          account.consumeUnlock();
          account.consumePost();
          await Promise.race([boards.post(FIGHT, true, () => boardDrawn?.()).catch(() => null), new Promise((r) => setTimeout(r, 2500))]);
          await account.saveProgressNow(1500);
          telemetry.stay();
          telemetry.flush(true, true);
          const u = new URL(location.href);
          u.searchParams.set('sandbox', '1');
          u.searchParams.set('mode', 'boss');
          u.searchParams.set('boss', next);
          u.searchParams.set('map', PLACE);
          location.href = u.toString();
        });
        return;
      }
      if (act === 'unlockgo') {
        account.signIn({ mode: 'boss', boss: unlockBoss, map: PLACE }, `spell_${unlockBoss}`).then((ok) => {
          if (ok && !account.bossLocked(unlockBoss)) {
            account.consumeUnlock();
            telemetry.stay();
            telemetry.flush(true, true);
            const u = new URL(location.href);
            u.searchParams.set('sandbox', '1');
            u.searchParams.set('mode', 'boss');
            u.searchParams.set('boss', unlockBoss);
            u.searchParams.set('map', PLACE);
            location.href = u.toString();
          }
        });
        return;
      }
      if (act === 'signin') {
        if (won) {
          const post = () => { account.consumePost(); return boards.post(FIGHT, true, () => boardDrawn?.()).then((r) => { account.saveProgress(); if (won && r.state !== 'none') won = { ...won, state: r.state }; menu.draw(); }); };
          if (account.isGuest) account.signIn({ post: FIGHT }, 'after_win').then((ok) => { if (ok) post(); else menu.draw(); });
          else post();
        } else {
          account.signIn(FIGHT && FIGHT !== 'rival' ? { mode: 'boss', boss: FIGHT, map: PLACE } : null, 'after_loss').then(() => menu.draw());
        }
        return;
      }
      if (act === 'resume' || act === 'again') { lockMouse(); if (net?.playing) shut(); else setPaused(false); return; }
      if (act === 'leave') {
        if (foe.started && foe.took > 0) {
          foe.started = false;
          telemetry.fightEnd({ boss: BOSS, outcome: 'quit', time: foe.took, hpDealtPct: Math.round((1 - foe.minLife) * 100), phase2: foe.two, ally: foe.ally });
        } else if (versus.started && versus.took > 0) {
          versus.started = false;
          const rHp = Math.max(0, life.hp('rival') || 0);
          telemetry.fightEnd({ boss: 'rival', outcome: 'quit', time: versus.took, hpDealtPct: Math.round((1 - Math.min(1, rHp / (life.most || RIVAL_LIFE))) * 100), phase2: rivalCall.on || rivalCall.done, ally: versus.ally });
        } else if (menu.page === 'after') telemetry.quitFight(FIGHT || MODE);
        telemetry.flush(true, true);
        return leave();
      }
      if (act === 'practise') start(device === 'pad');
      else if (act === 'friend') { copied = null; net.friend(); }
      else if (act === 'quick') net.quick();
      else if (act === 'warmup') { warming = true; seekSay('Looking for a rival'); start(device === 'pad'); }
      else if (act === 'copy') net.invite().then((r) => { copied = r; menu.draw(); });
      else if (act === 'home') { telemetry.stay(); telemetry.flush(true, true); location.href = home(); }
      else if (act === 'copylink') copyLink(l.link, (u) => { linkCopied = u; menu.draw(); });
      else if (act === 'pick') pickRules(l.rules);
      else if (act === 'vol') { SET.vol = to; SET.sound = to > 0; settle(); menu.draw(); }
      else if (act === 'sfx' || act === 'mus') { SET[act] = to; settle(); menu.draw(); }
      else if (act === 'quality') { const all = ['auto', ...GRADES.slice().reverse()]; SET.quality = all[cycle(all.indexOf(SET.quality), all.length, to)]; settle(); menu.draw(); }
      else if (act === 'place') goTo(CITY ? 'meadow' : VALE ? 'shibuya' : 'vale');
      else if (act === 'menus') { const i = MENUS.findIndex(([k]) => k === SET.menu); SET.menu = MENUS[cycle(i, MENUS.length, to)][0]; settle(); menu.draw(); setTimeout(() => sound?.cue('menu', { what: 'choose', set: SET.menu }), 260); }
      else if (act === 'piece') { const all = music.pieces, i = all.findIndex((p) => p.id === SET.piece); SET.piece = all[cycle(i, all.length, to)].id; settle(); menu.draw(); }
      else if (act === 'view') { SET.behind = !SET.behind; settle(); telemetry.view(third); menu.draw(); }
      else if (act === 'invert3' || act === 'invert1') { SET[act] = cycle(SET[act] | 0, INVERTS.length, to); settle(); menu.draw(); }
      else if (act === 'look') { SET.look = cycle(Number(SET.look) || 0, LOOK.length, to); settle(); menu.draw(); }
      else if (act === 'perf') { perf?.toggle(); menu.draw(); }
      else if (act === 'padkind') { const i = KINDS.findIndex(([k]) => k === SET.pad); SET.pad = KINDS[cycle(i, KINDS.length, to)][0]; settle(); showDevice(true); menu.draw(); }
      else if (act === 'touchlook') { SET.touchLook = cycle(Number(SET.touchLook ?? 2), LOOK.length, to); settle(); menu.draw(); }
      else if (act === 'touchlayout') openTouchEdit('settings');
      else if (act === 'touchsize') { SET.touchScale = slideToScale(to); settle(false); menu.draw(); }
      else if (act === 'touchop') { SET.touchOpacity = slideToOp(to); settle(false); menu.draw(); }
      else if (act === 'touchfixed') { SET.touchFixed = !SET.touchFixed; settle(false); menu.draw(); }
      else if (act === 'padlook') { SET.padLook = cycle(Number(SET.padLook ?? 2), LOOK.length, to); settle(); menu.draw(); }
      else if (act === 'padinvert') { SET.padInvert = cycle(SET.padInvert | 0, INVERTS.length, to); settle(); menu.draw(); }
      else if (act === 'rumble') { SET.rumble = SET.rumble === false; settle(); menu.draw(); }
      else if (act === 'unfull') { if (touch) touch.unfull(); else try { const stop = document.exitFullscreen ?? document.webkitExitFullscreen; if (stop && inFull()) Promise.resolve(stop.call(document)).catch(() => {}); screen.orientation?.unlock?.(); } catch {} menu.draw(); }
      else if (act === 'keycontrols') { waitPadRelease = true; device = 'keys'; setLastDevice('keys'); rumbleEnabled = false; showDevice(true); menu.draw(); }
      else if (act === 'padcontrols') { waitPadRelease = true; useDevice('pad'); showDevice(true); if (begun) byPad = true; }
      else if (act === 'back') { if (menu.page === 'card') page('settings'); else if (!begun && (net?.state.phase === 'waiting' || net?.state.phase === 'joining')) net.leave(); else page(begun ? 'pause' : 'main'); }
      else if (pages[act]) page(act);
    },
  }) : null;
  const controlsUI = menu ? createControlsUI({ menu, hear: (what) => sound?.cue('menu', { set: SET.menu, what }) }) : null;
  boardDrawn = () => { if (menu?.shown && ['after', 'board'].includes(menu.page)) menu.draw(); };
  if (!testing) {
    account.ready().then(() => { cleanGuestBar(); book?.refresh?.(); const pendingPost = account.consumePost(); if (pendingPost) boards.post(pendingPost, false, () => boardDrawn?.()).catch(() => null); if (menu?.shown) menu.draw(); });
    account.onChange(() => { cleanGuestBar(); book?.refresh?.(); if (menu?.shown) menu.draw(); });
  }
  const syncBinds = () => {
    if (spells) {
      const labels = slotLabels();
      labels.forEach((label, slot) => spellsBar.key(slot, label));
      spellsBar.also?.(spells.ally, binds.shortLabel('ally'));
      spellsBar.also2?.(spells.shared, binds.shortLabel('burden'));
      book?.setKeys(labels);
    }
    showDevice(true);
  };
  syncBinds();
  binds.onChange(syncBinds);
  // (what the menu shows follows what is going on with the other player)
  const draw = () => {
    if (!menu || !titled) return;
    const s = net.state, on = menu.page;
    const want = s.phase === 'joining' ? 'joining' : s.phase === 'waiting' ? (s.mode === 'quick' ? 'quick' : 'friend') : ['friend', 'quick', 'joining'].includes(on) ? 'main' : on;
    if (want !== on) page(want); else menu.draw();
  };
  // Which rules: kept from one visit to the next; in a duel, the keys 5 6 7 8 9 0 change them (the room's maker's do, for both).
  const KEYS = { Digit5: 'duel', Digit6: 'blast', Digit7: 'now', Digit8: 'ring', Digit9: 'fade', Digit0: 'spark' };
  let rulesKey = q.get('rules') ?? 'duel';
  try { if (dev && !q.has('rules')) rulesKey = localStorage.getItem('duel-rules-3') ?? 'duel'; } catch { /* nowhere to keep it */ }
  if (!duel?.sets[rulesKey]) rulesKey = 'duel';
  const pickRules = (key) => {
    rulesKey = key;
    try { localStorage.setItem('duel-rules-3', key); } catch { /* nowhere to keep it */ }
    if (net.playing) net.setRules(key); else { net.setRules(key); duel.again(key); }
    draw();
  };
  if (duel) { net.setRules(rulesKey); duel.use(rulesKey); }
  onNet = (s) => {
    telemetry.useRoom(net?.room ?? null);
    if (warming && s.phase === 'playing') {
      // a rival has come while the wait was being spent practising: the match begins over the practice, from its
      // first round, whatever was going on (a menu up, the game stopped)
      warming = false;
      seekSay('Your rival is here', 3200);
      if (paused) setPaused(false);
      if (menu?.shown) shut();
      input.hush = true; duel.forget();
    } else if (warming && s.phase !== 'waiting' && s.phase !== 'joining') {
      // (the looking came to nothing: the practice goes on as plain practice)
      warming = false; seekSay(null);
    } else if (s.phase === 'playing' && !begun) {
      // the other player is here: the title goes, and the page runs whatever the mouse is doing
      fromTitle(); input.hush = true;
      begun = true; paused = false; pauseEl.hidden = true;
      telemetry.playStart({ device, third, mode: duelling ? 'duel' : MODE, boss: BOSS || '', map: PLACE, lang: document.documentElement.lang || 'en' });
      title.classList.add('gone'); setTimeout(() => { if (begun) title.hidden = true; }, 1400);
      lockMouse();
      run();
    } else if (begun && s.phase === 'idle' && s.why) {
      // the duel ended under them: back to the title, which says why
      begun = false; document.exitPointerLock?.();
      paused = false; menuUp = false; sound?.dull(false);
      if (titleOn) toTitle('main'); else { title.hidden = false; title.classList.remove('gone'); run(); }
    }
    draw(); told();
  };
  addEventListener('blur', () => setPaused(true));
  addEventListener('pagehide', () => { touch?.clear(); setPaused(true); });
  for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { fitView(); if (menu?.shown && menu.page === 'pause') menu.draw(); });
  dom.addEventListener('webglcontextlost', (e) => { e.preventDefault(); telemetry.loadFailed('webgl_lost'); lack('The picture was lost: reload the page'); });
  if (!testing) dom.addEventListener('mousedown', (e) => { if ((e.button === 0 || e.button === 2) && begun && !paused && !deaf && !book?.shown && !menu?.shown && spells) telemetry.cast(SPELLS[spells.selected]?.key); });
  document.addEventListener('visibilitychange', () => { shown = !document.hidden; if (music) music.hidden = document.hidden; if (bossMusic) bossMusic.hidden = document.hidden; if (document.hidden) setPaused(true); else run(); });
  document.addEventListener('pointerlockchange', () => {
    const now = document.pointerLockElement === dom;
    if (locked && !now && !byPad) setPaused(true);
    // (against another player nothing stops: the menu is only laid over the fight, and goes when the mouse is taken up)
    if (menu && begun && net?.playing) { if (locked && !now) page('pause'); else if (now && menu.shown) shut(); }
    locked = now; if (now) byPad = false; told();
  });
  // (while it is played, the keys are the game's, not the browser's: on a French keyboard the 4 is an apostrophe, and
  // Firefox opens its quick find on one, which takes the focus and the mouse, and the game paused itself)
  addEventListener('keydown', (e) => {
    if (begun && !paused && !menu?.shown && (binds.boundKeyboardCodes().has(e.code) || /^Arrow/.test(e.code) || e.code === 'AltRight')) e.preventDefault();
  }, { capture: true });
  const shortcut = (code, e) => {
    if (e.repeat || controlsUI?.listening) return false;
    if (binds.matches('mute', code) && ((begun && !paused && !menu?.shown) || menu?.page === 'settings')) {
      SET.sound = !SET.sound;
      settle(false);
      if (menu?.shown) menu.draw();
      return true;
    }
    if (binds.matches('perf', code) && perf) {
      perf.toggle();
      if (menu?.page === 'settings') menu.draw();
      return true;
    }
    if (menu?.shown) {
      if (!begun || !binds.matches('pause', code)) return false;
      lockMouse();
      if (paused) setPaused(false); else if (net?.playing) shut();
      return true;
    }
    if (!begun || paused) return false;
    if (binds.matches('pause', code) || code === 'Escape') {
      if (net?.playing) { document.exitPointerLock?.(); if (menu) page('pause'); }
      else setPaused(true);
      return true;
    }
    if (binds.matches('hint', code)) hint.classList.toggle('off');
    else if (binds.matches('view', code) && me) { third = !third; telemetry.view(third); }
    else if (binds.matches('reset', code) && spells) resetMeadow();
    else if (binds.matches('dummy', code) && life && rival && MODE !== 'rival') { rival.dummy = !rival.dummy; life.dummy = rival.dummy; }
    else if (binds.matches('rival', code) && rival && document.pointerLockElement && MODE !== 'rival') rival.toggle();
    else return false;
    return true;
  };
  addEventListener('keydown', (e) => {
    if (controlsUI?.listening || touch?.editing) { if (e.code === 'Escape' && touch?.editing) { e.preventDefault(); touch.edit(false); } return; }
    waitPadRelease = false;
    useDevice('keys');
    if (shortcut(e.code, e)) { e.preventDefault(); return; }
    if (menu?.shown) { if (menu.key(e)) e.preventDefault(); return; }
    if (!begun) { if (!titleOn && !['F11', 'F12'].includes(e.code) && !e.ctrlKey && !e.metaKey && !e.altKey) start(false); return; }
    if (dev && duel && KEYS[e.code] && !e.repeat && (!net.playing || net.state.maker)) pickRules(KEYS[e.code]);
  });
  dom.addEventListener('mousedown', (e) => {
    if (document.pointerLockElement !== dom || !shortcut(`Mouse${e.button}`, e)) return;
    e.preventDefault();
    e.stopPropagation();
  });
  addEventListener('mousedown', (e) => {
    if (!menu?.shown || !binds.matches('pause', `Mouse${e.button}`)) return;
    if (e.button === 0 && e.target.closest?.('button, .up, #lang')) return;
    if (shortcut(`Mouse${e.button}`, e)) e.preventDefault();
  });
  addEventListener('mousedown', (e) => { if (touch?.editing || touch?.recent() || controlsUI?.listening || e.sourceCapabilities?.firesTouchEvents || (phone && device === 'touch')) return; waitPadRelease = false; useDevice('keys'); if (e.button !== 0) return; if (!begun) { if (!titleOn) start(false); } else if (paused) { if (!menu) { lockMouse(); setPaused(false); } } else if (!locked && !menu?.shown && !testing) lockMouse(); });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && !controlsUI?.listening && !touch?.editing) { waitPadRelease = false; useDevice('keys'); } });
  // A pad, looked at every frame, even while the game is stopped: any of its buttons says it is what is in hand; in a
  // menu its d-pad or left stick moves, its bottom button chooses and its right one goes back; and Start stops the
  // game and starts it again (against another player, lays the menu over the fight and takes it off).
  onGameplayPad = () => {
    if (device === 'pad' || waitPadRelease || controlsUI?.listening) return;
    const p = padNow();
    if (p) padKind = kindOf(p.id);
    useDevice('pad');
    if (begun) byPad = true;
  };
  const padMenu = createPadMenu({
    menu, root: lobby,
    onUse: (pad) => {
      if (waitPadRelease) return false;
      const nextKind = kindOf(pad.id);
      const changed = nextKind !== padKind;
      padKind = nextKind;
      if (menu?.shown && menu.page === 'controls' && device === 'keys') return false;
      const switchedOnControls = menu?.shown && menu.page === 'controls' && device !== 'pad';
      useDevice('pad');
      if (changed) showDevice(true);
      if (begun) byPad = true;
      return switchedOnControls;
    },
    onCancelListening: () => { waitPadRelease = true; controlsUI?.cancel(true); },
    canStart: () => begun && (!menu?.shown || paused || Boolean(net?.playing)),
    onStart: (inMenu) => {
      if (inMenu) { if (paused) setPaused(false); else if (net?.playing) shut(); }
      else { byPad = true; if (net?.playing) page('pause'); else setPaused(true); }
    },
  });
  const padWatch = () => {
    const pad = testing || q.has('nopad') ? null : padNow();
    if (pad) {
      const { any, tilt } = padActive(pad);
      if (waitPadRelease && !any && tilt < 0.35) waitPadRelease = false;
      if (!waitPadRelease && !controlsUI?.listening && any && !begun && !titleOn) start(true);
    }
    padMenu.step(pad, { listening: Boolean(controlsUI?.listening), inMenu: Boolean(menu?.shown) });
    requestAnimationFrame(padWatch);
  };
  requestAnimationFrame(padWatch);
  addEventListener('gamepaddisconnected', () => {
    if (testing || q.has('nopad') || device !== 'pad') return;
    padCast = false; spells?.release(); input.clear();
    if (begun && !paused && !net?.playing) setPaused(true);
  });
  // A phone: a finger on the screen says the screen is what is in hand (touch.js) and begins the game as a click does;
  // the eye is then held on a foe by itself (lockon.js); its pause is a button; and held on its end, the game waits.
  // Each spell carried is a button of its own there, taken in hand and cast by the one touch; the Domain's choice is its own buttons.
  let openTouchEdit = () => {};
  if (touch) {
    const upright = () => Boolean(globalThis.matchMedia?.('(orientation: portrait)').matches);
    let editFrom = '';
    openTouchEdit = (from) => {
      editFrom = from;
      if (from === 'settings') { menu?.hide(); document.body.classList.remove('blurred', 'menued'); }
      else { paused = true; sound?.dull(true); touch.clear(); run(); }
      touch.use(true); touch.show(true); touch.edit(true);
    };
    touch.onTouch = () => { useDevice('touch'); byPad = true; if (!begun) { if (!titleOn && !upright() && !document.body.classList.contains('launching')) start(true); } else if (paused && !menu && !upright() && !touch.editing) setPaused(false); };
    touch.medal = (i, key = '') => medallion(SPELLS[i], i, 'ui/', key);
    touch.sticky = SPELLS.findIndex((s) => s.key === 'domain');
    touch.onSelect = (i) => { if (spells && begun && !paused && !deaf && i !== spells.selected) spells.select(i); };
    touch.onChoice = (key) => { if (begun && !paused && !deaf) domain?.choose(key); };
    touch.onPause = () => { if (!begun) return; byPad = true; if (net?.playing) page('pause'); else setPaused(true); };
    touch.onPrefs = ({ scale, opacity, fixed }) => { SET.touchScale = scale; SET.touchOpacity = opacity; SET.touchFixed = fixed; settle(false); };
    touch.onEdit = (on) => {
      if (on) return;
      const from = editFrom; editFrom = '';
      if (from === 'settings') { if (menu && begun) page('settings'); }
      else if (from === 'play') { paused = false; sound?.dull(false); run(); }
    };
    touch.onTool = (what) => {
      if (what === 'mute' && begun && !paused) { SET.sound = !SET.sound; settle(false); }
      else if (what === 'edit' && begun && !paused) openTouchEdit('play');
    };
    globalThis.matchMedia?.('(orientation: portrait)').addEventListener?.('change', (e) => { if (e.matches && device === 'touch' && begun) setPaused(true); });
  }
  // (with a pad plugged in, they are told it can begin the game too)
  addEventListener('gamepadconnected', () => { if (!testing) begin.textContent = 'Click, or press any button, to begin'; });
  if (!testing && !q.has('nopad')) {
    const p0 = padNow();
    if (p0) {
      if (begin) begin.textContent = 'Click, or press any button, to begin';
      if (lastDevice() === 'pad') { padKind = kindOf(p0.id); useDevice('pad'); byPad = true; }
    }
  }
  // Patch may ask for less to be drawn on a PC that struggles: it lowers the pixel ratio the page sees, so the view is fitted again
  window.patch?.addEventListener?.('qualitychange', () => { renderer.setPixelRatio(pixelRatio()); fitView(); });
  // ready: the bar is full, and they are asked to begin
  ready = true;
  if (!testing) telemetry.worldReady({ loadMs: Math.round(performance.now()), grade: grade.name, phone, mode: MODE, boss: BOSS || '', map: PLACE });
  bar?.style.setProperty('--p', 1);
  loading?.remove();
  // (a phone: it is begun by a finger, and says so before one has been set down)
  if (phone && begin) begin.textContent = 'Tap to begin';
  if (begin) begin.hidden = titleOn;
  // (the sandbox, as it was chosen on the way in: the target dummy that counts every blow; or the rival; or neither,
  // and the one to be fought, who is called once it is begun)
  if (!titleOn && rival && life && !testing) {
    rival.dummy = MODE !== 'rival'; life.dummy = MODE === 'dummy'; life.harm = MODE === 'rival'; life.lasting = MODE === 'rival'; if (MODE === 'rival') life.most = RIVAL_LIFE; training?.stop();
    if (MODE === 'boss' && foe.who && rival.present) rival.toggle();
  }
  // (a duel: the cover goes, and there is the meadow with the menu over it)
  if (titleOn) { title.classList.add('gone'); setTimeout(() => { title.hidden = true; }, 1400); toTitle('main'); }
  if (testing) start(false);
  // (Patch's test holds the walking keys for a few seconds, several times over, and looks for the picture moving each
  // time: so once they have been let go a while, the duel is begun again, and he walks from his own end each time and
  // not into the ring's edge.)
  if (testing && duel) {
    const walk = new Set(); let idle = 0, from = null;
    addEventListener('keydown', (e) => { if (!deaf && binds.matches('forward', e.code)) walk.add(e.code); });
    addEventListener('keyup', (e) => walk.delete(e.code));
    setInterval(() => {
      if (!begun || duel.game.phase !== 'fight') { from = null; idle = 0; return; }
      from ??= { x: walker.feet.x, z: walker.feet.z };
      idle = walk.size ? 0 : idle + 0.25;
      if (idle >= 2 && Math.hypot(walker.feet.x - from.x, walker.feet.z - from.z) > 3) { from = null; idle = 0; duel.again(rulesKey); }
    }, 250);
  }
  // (opened from a friend's link: straight into their room)
  net?.launched().then((code) => { if (code) net.join(code); });
}
lab.reset = resetMeadow;
lab.life = life;
lab.melee = melee;
if (dev || capture || testing || /^(localhost|127\.0\.0\.1)$/i.test(location.hostname)) {
  lab.nudge = nudge;
  lab.after = (w) => { won = w; fightOver(); };
}
lab.ready = true;
// for the measuring tools
window.__block = { ready: true, timings, set() {} };
// (the measuring tools go straight in)
lab.begin = () => { if (!begun) { leaveTitle?.(); begun = true; title?.remove(); run(); } };
