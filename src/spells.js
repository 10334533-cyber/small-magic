// The spells, and casting them.
//
// The staff holds one spell at a time (1 to 4, or the wheel). The left button casts it: some are thrown when the
// button is let go, and are bigger the longer it was held; some pour for as long as it is held.
//   Earth   held, the look writes circles of runes on the ground; let go, out of each a pillar of rock rises and goes after
//           the rival, and strikes it; the pillars stand until broken (earth.js). (It took Fire's place; Fire is still written below.)
//   Defensive Magic  drawn: held, the world all but stops and the look lays hexagons of light where it goes, a few metres
//           out; let go, they stand, a ward that stops what comes through it (barrier.js). (It took Frost's place; Frost is
//           still written below.)
//   Sky Manipulation  held, the space where the look falls is grabbed and drawn out as the look turns; let go, it
//           snaps back; drawn too far, it breaks like glass. The other button: Thin Ice Breaker (sky.js). (It took Wind's place.)
//   Wind    thrown. A gust that lays the grass flat ahead, strips leaves, and drives fire on. Held: a longer, wider one.
//   Domain  held, and while it is held another spell's key says whose domain (domain.js): 1 and 2 the Shrine, a
//           dome in which everything is cut over and over; 3 Uro's Cloth of the Sky (cloth.js), worked with Sky
//           Manipulation's buttons while it stands. (It took the place of Growth, which is still written below.)
//   Blue    pressed, opens where the look meets something and draws all in for five seconds; the other button, held,
//           draws a way for it to go along (gojo.js). (It took Singularity's place.)
//   Red     pressed, a cone that throws all off; the other button, a red light loosed far that bursts where it
//           strikes. Red meeting Blue makes a Hollow Purple (gojo.js). (It took Tornado's place.)
//   Tornado  called down over a place (twister.js), then led about by where the staff points for as long as the button is down.
//   Singularity  held open over a place for as long as the button is down (hole.js); let go, it shuts and throws out what it took.
//   Zoltraak  drawn: held, the world all but stops and the look writes small circles in the air; let go, each looses a
//           beam at the place the eye was on, one after another (zoltraak.js). (It took the Explosion's place.)
//   Cleave  drawn: held while the staff is swept across what is to be cut, let go to cut it (cleave.js): a line, a
//           frozen instant, and everything it crossed comes apart along it.
//   Hollow Purple  gathered: held while a blue light and a red one come together before the eye; once they are one, let
//           go, and a sphere goes straight out along the look, and what it passes through is gone (purple.js).
// Every spell is a light, and where a poured one works it draws its seal on the ground.
// What each does is said plainly on its row (`does`: what holding, letting go and the other button do, and what it
// does to what it meets), for the line under the bar when it is taken in hand and for its page of the book.
import * as THREE from 'three';
import { binds } from './binds.js';

/** The Colossus is not finished: he is in the game only when the address says ?colossus. */
export const COLOSSUS = new URLSearchParams(location.search).has('colossus');
export const SPELLS = [
  { key: 'earth', name: 'Earth', colour: '#d9933f', pour: false, sides: 3, art: false, says: 'Rings of runes written on the ground wherever you look. Let go, and a pillar of rock rises out of each and goes after your foe; the pillars stand until something breaks them.', cast: 'Hold and look about to write the rings, let go to raise them', does: ['Hold and look around to write up to eight rune rings on the ground.', 'Let go: a rock pillar rises from each ring, chases your target and throws it.', 'The pillars stay standing until something breaks them.'] },
  { key: 'barrier', name: 'Defensive Magic', colour: '#7fe8ff', pour: false, sides: 6, art: false, says: 'A ward of hexagons of light stands before you at once and turns as you look. It stops whatever comes through it, a blow, a cut, fire, a hand reaching for you: all but the greatest things, which break it. Let go and it stands where it was a moment.', cast: 'Hold to keep the ward before you, let go to leave it standing; the other button raises a sphere about you', does: ['Hold: a wall of light stands in front of you and turns with your view.', 'It blocks blows, cuts, fire and grabs; only the biggest attacks break it.', 'Right button: a sphere of light all around you.'] },
  { key: 'sky', name: 'Sky Manipulation', colour: '#f0dca0', pour: false, sides: 4, art: false, says: 'The space where you look is grabbed and drawn out as you turn. Let go and it snaps back; drawn too far, it breaks like glass.', cast: 'Hold and turn to stretch it, let go to snap it back; the other button: Thin Ice Breaker', does: ['Hold and turn your view to grab the air and stretch it; your target is dragged along.', 'Let go to snap it forward. Stretched too far, it shatters and blasts everything near.', 'Right button, held then released: Thin Ice Breaker, a punch that breaks the air.'] },
  { key: 'domain', name: 'Domain Expansion', colour: '#ff3b3b', pour: false, sides: 5, art: false, says: 'A domain rises about you. The Shrine: everything inside is cut over and over; its third kind has no walls and covers the whole map. The Unlimited Void: every enemy inside freezes and slowly wears down. Astral Firmament: auroras and nebulae follow you while homing stars and eight constellations strike your foes.', cast: 'Hold, then press 1 or 2 for the Shrine, 3 for the Open Shrine, 4 for the Unlimited Void, 5 for Astral Firmament; with 4 held, the wheel makes it wider or narrower', does: ['Hold, then press 1, 2, 3, 4 or 5 to choose a domain. Let go without choosing and nothing happens.', '1 and 2 close a dome around you: everything inside is cut again and again.', '3 has no dome: black cuts strike your enemy anywhere on the map.', '4 opens the Unlimited Void: enemies inside freeze and slowly take damage, except anyone touching you.', 'Let go right after pressing 4 for a split-second Void: enemies are stunned for a moment, and it is ready again sooner.', '5 opens Astral Firmament: stars pursue your enemies and eight constellations appear as you travel. Aim and click or fly near one to unleash its attack.', 'The Helix Nebula strikes from the sky. The Pillars of Creation close around your target before the domain ends.'] },
  { key: 'zoltraak', name: 'Zoltraak', colour: '#c9a8ff', pour: false, sides: 8, art: false, says: 'The world all but stops and you write small circles in the air. Let go, and each looses a beam at what you were looking at, one after another.', cast: 'Hold and look to write the circles, let go to fire them; the other button: the great one', does: ['Hold: time nearly stops while you draw small circles in the air.', 'Let go: each circle fires a homing beam at what you were looking at.', 'Right button: the great Zoltraak, one huge beam that goes through buildings.'] },
  { key: 'limitless', name: 'Limitless', colour: '#8fb8ff', pour: false, sides: 8, art: false, says: 'Blue pulls everything in. Red throws everything off. Two halves of one spell: bring them together and they make a Hollow Purple.', cast: 'Left button is Blue, right button is Red; a click and a hold do different things', does: ['Left click: Blue pulls your target to you, or pulls you to where you aim.', 'Left hold: a point of gravity grows where you aim and crushes what it catches. The wheel moves it nearer or farther. Let go: it collapses.', 'Right click: a fast red shot that follows your target and bursts where it hits.', 'Right hold: the world goes dark as a red orb gathers. Let go: it blasts away everything in front of you.', 'Red hitting a held Blue makes a Hollow Purple: a huge sphere that erases everything inside it.'], wait: 'Blue 2 s, held 9 s \u00b7 Red 3 s, held 7 s' },
  { key: 'time', name: 'Time', colour: '#ffd98a', pour: false, sides: 12, art: 8, says: 'Everything stops where it is, and you walk on. Wound back, what was broken mends. While it is in hand your stand is at your back.', cast: 'Press to stop time, hold to wind it back, press again to let it go; the right button, your stand\'s blow; held, its rush', does: ['Press: everything stops for eight seconds, and only you can move.', 'Hold to rewind: what was broken is repaired. Press again to let time go.', 'Right button: your stand punches; hold it for a rush of blows.'] },
  { key: 'cleave', name: 'Cleave', colour: '#fff1c9', pour: false, sides: 2, art: 9, says: 'A line drawn across the view. Everything it crosses comes apart along it, the hill too, and Mahoraga with it, for a while.', cast: 'Click to stop time, drag the line, let go to cut; hold the other button for a barrage of black cuts, faster and faster, that drive back what they strike', does: ['Click: time stops. Drag a line across the screen and let go to cut.', 'Everything the line crosses is cut in two: hills, buildings, and Mahoraga for a while.', 'Right button, held: a barrage of black cuts that pushes your target back.'] },
  { key: 'purple', name: 'Hollow Purple', colour: '#b46bff', pour: false, sides: 6, art: false, says: 'Draw and Spurn, blue and red, brought together and made one, and thrown: whatever it passes through is simply gone, leaving a clean round trench.', cast: 'Hold to make it, let go to throw; hold on for its four lines, and it is unbound, nearly twice the size', does: ['Hold until the blue light and the red light become one, then let go to throw it.', 'It flies straight ahead and erases everything it passes through.', 'Keep holding through its four lines and it is nearly twice as large.'] },
  // (on -: the Ten Shadows, held through the words; Oddava's, mahoraga.js)
  { key: 'mahoraga', name: 'Mahoraga', colour: '#e6d6ae', pour: false, sides: 8, art: false, says: 'The Ten Shadows: the Divine General Mahoraga. He hunts you, and learns from each attack he survives; the wheel over his head turns, and he grows. Cut him with the Cleave and he puts himself back together.', cast: 'Hold through the four lines to summon him; let go sooner and nothing comes; bring him down to make him yours; once tamed, press 0 to take him; the right button switches rituals', does: ['Hold through the four lines to summon him. He hunts you.', 'He adapts to each kind of attack he survives: change attack when his wheel turns.', 'Defeat him and he is yours: after that he fights at your side.'] },
  // (on =: Lize, as Mahoraga is called: lize.js)
  { key: 'lize', name: 'Lize', colour: '#ff5a3c', pour: false, sides: 5, art: false, says: 'Sister Lize, the Ember Veil. A sister walks out of the ash, hooded, her hands joined; she closes them on a small flame and takes fire, hem and hair. She glides, and is never where she was: she goes to ash and is behind you, or about you, a cleave of fire cut at you from each place. Where her flames fall the ground burns. Bring her down a way and her Vigil of Cinders closes over the meadow.', cast: 'Hold through the three lines to call her; let go sooner and nothing comes; bring her down before she fells you', does: ['Hold through the three lines to call her: a boss fight begins.', 'She turns to ash and reappears behind or around you, cutting with fire each time.', 'The ground burns where her flames fall. Bring her life down and her domain closes over the map.'] },
  // (on the key after =: Gilgamesh, the golden king: king.js)
  { key: 'king', name: 'Gilgamesh', colour: '#f0c35a', pour: false, sides: 8, art: false, says: 'Gilgamesh, king of Uruk, the golden king, keeper of every treasure under heaven. He stands with his arms folded and his treasury is thrown at you out of seals, without a pause: behind him, over you, round you, under you. His chains hold you where you stand; his hand throws you through a seal into what he has made ready. He has eight arms, and shows them a pair at a time as he is hurt: bow and sickle-sword, spear and shield, tablet and mace; each pair makes him faster. Twice he raises Uruk about you, and none leave it; and at the last he parts heaven from earth along a lane of light.', cast: 'Hold through the three lines to call him; let go sooner and nothing comes; strike him hard while he holds his blade up, and it breaks', does: ['Hold through the three lines to call him: a boss fight begins.', 'His treasury flies at you from seals on every side, and his chains hold you in place.', 'Hit him hard while he raises his blade, and it breaks.'] },
  // (on the key after that: Brother Ansel, the Penitent: penitent.js)
  { key: 'briar', name: 'Ansel', colour: '#c2182f', pour: false, sides: 5, art: false, says: 'Brother Ansel, the Penitent, of Sister Lize\'s house: he kept its fast forty years, and what he would not feed grew in him. He walks with his hands joined and the briar out of his back fights for him: a cane thrown like a whip, three from three sides, one up out of the ground under you, two round him low. A cane that takes hold of you draws you in, and he feeds, and is mended. Once he kneels, and the ground about you comes up in rings. Brought to half he stops asking to be forgiven, and nothing more comes out of the ground: ten canes, four of them legs that carry him and hang him in the air; his thorned hand; three canes bound into a club that throws you a long way; a cane that takes you from far off and whirls you, or draws you up to be struck from place to place in the air. Twice he binds six into one great club and holds it over him.', cast: 'Hold through the three lines to call him; let go sooner and nothing comes; strike him hard while he has you, while he kneels or while he holds his great club up, and it breaks; stand between the rings; be out from before the club', does: ['Hold through the three lines to call him: a boss fight begins.', 'His briar whips you, grabs you and drags you in; while he holds you, he heals.', 'Hit him hard while he holds you, kneels or raises his great club, and it breaks.'] },
  // (and after him: Carmilla of the Crimson Court, and her Masquerade: carmilla.js)
  { key: 'carmilla', name: 'Carmilla', colour: '#b3122c', pour: false, sides: 6, art: false, says: 'Carmilla of the Crimson Court, a countess of the old blood. She does not hurry. Claws like a waltz, a lunge with a blade of blood, needles thrown one after another, spears raining from above; hit her hard and she turns to mist and stands somewhere else. Her domain is the Masquerade: a closed ballroom under a red moon, and a court of masked dancers she hides among. Find her and strike her to break it. At half life the Crimson Court begins and lasts until she falls: night, a ballroom floor of dark wood, dancers everywhere and her court watching from the seats. She hides among the dancers and strikes out of them, or flies up on bat wings with a chalice whose blood fights for her: lashes, spears, then a sphere of blood that sends streams homing after you. If her waltz touches you, she takes you as her partner.', cast: 'Hold through the words to call her', does: ['Hold through the words to call her: a boss fight begins.', 'In her ballroom she hides among the dancers: the one with red eyes is her.', 'Hit her when she bows or lands. Nothing hurts her inside her sphere of blood.'] },
  // (the first spells of the game this one was made from, carried again: in the book, to be put on a key)
  { key: 'fire', name: 'Fire', colour: '#ff7a1c', pour: false, sides: 3, art: 1, says: 'A bolt that bursts where it lands, and sets light to what will burn.', cast: 'Hold for a ball of it, let go to throw', does: ['Hold to grow a ball of fire, let go to throw it.', 'It bursts where it lands and sets fire to anything that can burn.', 'Wind spreads fire. Frost puts it out.'] },
  { key: 'frost', name: 'Frost', colour: '#9fe6ff', pour: true, sides: 6, art: 2, says: 'Cold that whitens the grass, puts out fire, and freezes water hard enough to walk on.', cast: 'Hold to pour it', does: ['Hold to pour cold where you aim.', 'It puts out fire and freezes water hard enough to walk on.'] },
  { key: 'wind', name: 'Wind', colour: '#dffff0', pour: false, sides: 4, art: 3, says: 'A gust that lays the grass flat, strips the leaves, and drives fire on.', cast: 'Hold for a wider one, let go to throw', does: ['Hold for a wider gust, let go to throw it.', 'It flattens grass, strips leaves and drives fire forward.'] },
  { key: 'growth', name: 'Growth', colour: '#7dff5a', pour: true, sides: 5, art: 4, says: 'What was burnt or frozen comes back, and more: long grass, and flowers where there were none.', cast: 'Hold to pour it', does: ['Hold to pour it where you aim.', 'Burnt or frozen ground grows back, with long grass and flowers.'] },
  { key: 'explosion', name: 'Explosion', colour: '#ff4a1c', pour: false, sides: 8, art: 5, says: 'Circles gather in the sky over a place, and then nothing is left standing there.', cast: 'Hold until it goes; let go sooner and it comes to nothing', does: ['Hold until the circles in the sky are complete: everything under them is destroyed.', 'Let go too soon and nothing happens.'] },
  { key: 'singularity', name: 'Singularity', colour: '#a06bff', pour: false, sides: 7, art: 6, says: 'A black hole, held open over a place. It takes in whatever is near, and throws it all out as it shuts.', cast: 'Hold it open, let go to shut it', does: ['Hold: a black hole stays open where you aim and swallows whatever is near.', 'Let go: it shuts and throws everything back out.'] },
  { key: 'tornado', name: 'Tornado', colour: '#8fe0e4', pour: false, sides: 9, art: 7, says: 'A whirlwind called down over a place, and led about by where the staff points.', cast: 'Hold to lead it, let go to leave it', does: ['Hold: a whirlwind comes down and follows where your staff points.', 'Let go to leave it where it is.'] },
  { key: 'zenith', name: 'Zenith', colour: '#ffb42a', pour: false, sides: 6, art: 'zenith', says: 'A sun made over the staff. It carries you up into the sky under it, and is thrown at where you look.', cast: 'Hold, and it lifts you; look where it should go; let go to throw it', does: ['Hold: a sun forms over your staff and lifts you into the sky.', 'Look where it should go, then let go to throw it.'] },
  { key: 'doom', name: 'Doom', colour: '#e8262a', pour: false, sides: 13, art: 'doom', says: 'A red hole opens in the sky over the place you look at. While you hold it, it pulls up everything under it: buildings, and whoever you are fighting. Let go, and it shuts and throws it all back down.', cast: 'Hold to keep it open, let go to shut it', does: ['Hold: a red hole opens in the sky and pulls up everything under it, enemies included.', 'Let go: it shuts and throws everything back down.'] },
  // (Mahoraga's wheel carried for him, and he called as their protector: burden.js. Once he is theirs it has a key of its
  // own, the one after his)
  { key: 'burden', name: 'Shared Burden', colour: '#f1d9a4', pour: false, sides: 8, art: false, says: 'You carry Mahoraga\'s wheel for him. While you do, every hit a boss lands on him hurts you instead, and he still learns from it. A blow that would kill him outright costs you half your life. Once he has adapted to it, he can take it himself.', cast: 'Click to carry his wheel, click again to give it back; hold the other button and he guards where you aim', does: ['Click: you carry his wheel. Boss damage to Mahoraga goes to you instead, and he adapts to it.', 'A blow that would kill him in one hit costs you half your life. Anything else costs you the same share of your life as it would have cost him.', 'Click again to give the wheel back. It also drops if you are knocked down.', 'Hold the right button: Mahoraga dashes in front of where you aim and takes every hit meant for you, for as long as you hold it.', 'Turn your view to move him. Let go, and he dashes back at your enemy.', 'A grab aimed at you catches him instead: your guard drops and it goes on cooldown.'] },
  { key: 'colossus', name: 'Colossus', colour: '#ffd27a', pour: false, sides: 10, sandbox: true },
].filter((s) => s.key !== 'colossus' || COLOSSUS);
/**
 * The keys spells are carried on, in their order, as a keyboard calls them. The staff carries one spell to a key (the
 * bar): fewer than there are spells. Which are carried is the player's to choose, in the book of spells (book.js),
 * and as made it is the first of the list.
 */
export const CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'];
export const CARRIED = CODES.length;
/**
 * Mahoraga, once he has been brought down, is theirs to call, and has a key of his own after the nine for as long as
 * he is on none of them: the tenth of the row of numbers, which every keyboard has there. (He was on the key after
 * it while there were fourteen keys; with nine, he was to be found in the book only, and was taken for lost.)
 */
export const ALLY_CODE = 'Digit0', ALLY_KEY = '0';
/**
 * And the wheel carried for him (burden.js) has the key after his, for as long as it is on none of the nine: the one a
 * keyboard has next to its nought, whatever is written on it there (a hyphen on some, a bracket on others, as
 * `burdenKey` says once it has been pressed, and guesses by the tongue of the browser until then).
 */
export const BURDEN_CODE = 'Minus';
let burdenSign = /^fr/i.test(globalThis.navigator?.language ?? '') ? ')' : /^de/i.test(globalThis.navigator?.language ?? '') ? 'ß' : /^es/i.test(globalThis.navigator?.language ?? '') ? "'" : '-';
export const burdenKey = () => burdenSign;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** How long each waits after it is cast (s): by how much it takes. Zoltraak's shots two seconds; the great ones twenty. */
export const COOL = { slash: 0.7, sky: 5, skybreak: 4, zoltraak: 2, great: 20, cleave: 4, grid: 6, barrier: 4, sphere: 7, domain: 20, purple: 20, time: 15, earth: 6, blue: 9, bluestep: 2, red: 3, redshot: 7, wind: 2, fire: 2, doom: 20, explosion: 8, singularity: 8, tornado: 8, zenith: 15, burden: 6, ward: 10 };
/** What a spell has to wait, said for whoever reads its page or takes it in hand: its own wait, and its other button's. */
const OTHER = { barrier: 'sphere', sky: 'skybreak', zoltraak: 'great', burden: 'ward' };
for (const s of SPELLS) if (COOL[s.key]) s.wait = `Cooldown ${COOL[s.key]} s${OTHER[s.key] ? ` \u00b7 right button ${COOL[OTHER[s.key]]} s` : ''}`;
/** The other button's spell, for each that has one (it waits on its own). */
const ALT = { sky: 'skybreak', cleave: 'slash', zoltraak: 'great', barrier: 'sphere', burden: 'ward' };

export function createSpells({ carmilla = null, briar = null, king = null, lize = null, barrage = null, mahoraga = null, entities = null, blueMoon = null, world, air, fx, fire, staff, beam, ruin, blast, hole, twister, time, cleave, giant, purple, domain, barrier, zoltraak, grid, gojo, earth, camera, walker, dom, onSelect, carried = null, onBar = null, own = () => true, zenith = null, doom = null, burden = null }) {
  // (Zenith's sun in hand: zenith.js; Doom's hole held open: doom.js)
  let noon = false, dooming = false;
  const U = air.uniforms, rnd = fx.rnd, cols = SPELLS.map((s) => new THREE.Color(s.colour));
  const dir = V(0, 0, -1), tip = V(0, 0, 0), tmp = V(0, 0, 0), flat = V(0, 0, 0);
  const bolts = [], gusts = [], flash = { x: 0, y: -999, z: 0, power: 0, r: 1, c: [1, 1, 1] }, shock = { x: 0, z: 0, r: 1, power: 0 };
  // (Blue's bead held: blueMoon, gather.js)
  let blueHeld = false;
  // (Limitless in hand: how long each button has been down, what of it is under way, and whoever plays drawn from a place to a place)
  const lim = { l: 0, r: 0, lOn: false, rOn: false, lHeld: false, rHeld: false, lEnd: false, stepT: -1, far: 26, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3() };
  let selected = 0, down = false, hold = 0, sealPower = 0, cooldown = 0, kick = 0, beamPower = 0, beamKind = 'frost', channel = false, tether = false, leash = false;
  const beamTo = V(0, 0, -1);
  const select = (i) => {
    // (carried up under Zenith's sun, the spell in hand is not changed)
    if (zenith?.locked) return;
    if (dooming) { dooming = false; doom.release(); cd.doom = COOL.doom; }
    if (blueHeld) { blueHeld = false; blueMoon?.release(); }
    if (lim.lHeld) gojo?.implode(); lim.lOn = lim.rOn = lim.lHeld = lim.rHeld = lim.lEnd = false; lim.stepT = -1;
    // (while a domain is held, another spell's key says whose it is, and the spell in hand stays as it is)
    if (SPELLS[selected]?.key === 'domain' && domain?.choose(SPELLS[((i % SPELLS.length) + SPELLS.length) % SPELLS.length].key)) return;
    if (time && time.phase !== 'idle' && ((i % SPELLS.length) + SPELLS.length) % SPELLS.length !== selected) time.end(); if (channel) { channel = false; blast.cancel(); } if (tether) { tether = false; hole.release(); cd.singularity = COOL.singularity; } if (leash) { leash = false; twister.release(); cd.tornado = COOL.tornado; } cleave?.cancel(); purple?.cancel(); domain?.cancel(); barrier?.cancel(); zoltraak?.cancel(); earth?.cancel(); sky?.cancel(); mahoraga?.cancel(); lize?.cancel(); king?.cancel(); briar?.cancel(); if (giant?.busy && giant.phase !== 'after') giant.clear(); selected = ((i % SPELLS.length) + SPELLS.length) % SPELLS.length; hold = 0; onSelect?.(selected); };
  // The bar: the spells carried, one to a key (`carried`: which, as they were left; else the first of the list).
  const bar = [...new Set((carried ?? []).filter((i) => Number.isInteger(i) && i >= 0 && i < SPELLS.length))].slice(0, CARRIED);
  for (let i = 0; bar.length < Math.min(CARRIED, SPELLS.length); i++) if (!bar.includes(i)) bar.push(i);
  /** To the next spell carried, or the one before (from one that is on no key: to the first). */
  // (Mahoraga, theirs and on no key of the nine: he comes after them, on his own key and as the wheel goes round)
  const allyAt = SPELLS.findIndex((s) => s.key === 'mahoraga');
  const ally = () => (allyAt >= 0 && mahoraga?.tamed && !bar.includes(allyAt) ? allyAt : -1);
  // (and his wheel carried, likewise: after him, on the key after his)
  const burdenAt = SPELLS.findIndex((s) => s.key === 'burden'), wasBurden = { on: false, ward: false };
  const shared = () => (burdenAt >= 0 && burden && mahoraga?.tamed && !bar.includes(burdenAt) ? burdenAt : -1);
  const step = (by) => { const more = [ally(), shared()].filter((i) => i >= 0), n = bar.length + more.length, at = more.includes(selected) ? bar.length + more.indexOf(selected) : bar.indexOf(selected), to = at < 0 ? 0 : (at + Math.sign(by) + n) % n; select(to < bar.length ? bar[to] : more[to - bar.length]); };
  let downCode = null;
  if (dom) {
    const press = (code, repeat = false) => {
      if (!own()) return;
      if (binds.matches('cast', code) && !repeat) { down = true; downCode = code; }
      if (binds.matches('slot4', code)) fourHeld = true;
      if (meleeOn) return;
      const n = binds.slotIndex(code), choosing = SPELLS[selected]?.key === 'domain';
      if (n >= 0 && n < 5 && choosing && domain?.choose(['earth', 'barrier', 'sky', 'domain', 'zoltraak'][n])) return;
      if (n >= 0 && n < bar.length && n !== taken) {
        const i = bar[n];
        if (!repeat && i === selected && SPELLS[i].key === 'mahoraga') mahoraga?.toggle();
        select(i);
      }
      if (choosing) return;
      const a = binds.matches('ally', code) ? ally() : binds.matches('burden', code) ? shared() : -1;
      if (a >= 0) select(a);
    };
    const release = (code) => {
      if (code === downCode) { down = false; downCode = null; }
      if (binds.matches('slot4', code)) fourHeld = false;
    };
    dom.addEventListener('mousedown', (e) => { if (document.pointerLockElement === dom) press(`Mouse${e.button}`); });
    addEventListener('mouseup', (e) => release(`Mouse${e.button}`));
    addEventListener('keydown', (e) => {
      if (e.code === BURDEN_CODE && e.key?.length === 1 && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) burdenSign = e.key;
      press(e.code, e.repeat);
    });
    addEventListener('keyup', (e) => release(e.code));
    addEventListener('blur', () => { down = fourHeld = false; downCode = null; });
    dom.addEventListener('wheel', (e) => { if (meleeOn || !own()) return; if (fourHeld && domain) { domain.size = domain.size - Math.sign(e.deltaY) * 3; sizeShow(domain.size); return; }
      // (Limitless, the left button down: the wheel is Blue's, how far out along the look it is held, and takes no other spell:
      // "controle de la distance entre moi et l'orbe à la molette, en bloquant le changement de sorts")
      if (SPELLS[selected]?.key === 'limitless' && lim.lOn && down) { if (lim.lHeld) lim.far = Math.max(6, Math.min(80, lim.far - Math.sign(e.deltaY) * 4)); return; }
      step(Math.sign(e.deltaY)); });
  }
  // (a number that is the stand's, when there is one: 8, its bar's (guardian.js); -1, none)
  let taken = -1;
  let lit = false, altNow = false, altWas = false, gridPassed = null, downWas = false, sigils = null, kickWas = 0, meleeOn = false, sky = null, slashes = null, cloth = null;
  const cd = {}, raw = { down: false, alt: false };
  let tWas = 'idle', bWas = 'idle';
  // (the 4 held: the wheel makes the domain wider or narrower, and says how wide)
  let fourHeld = false, sizeT = 0, sizeEl = null;
  const sizeShow = (r) => { if (!sizeEl) { sizeEl = document.createElement('div'); sizeEl.style.cssText = 'position:fixed;left:50%;top:62%;transform:translateX(-50%);font:600 15px Georgia,serif;letter-spacing:.2em;color:#ffd0c8;text-shadow:0 0 10px #c0101a,0 1px 3px #000;pointer-events:none;z-index:20;text-transform:uppercase;transition:opacity .3s;'; document.body.appendChild(sizeEl); } sizeEl.textContent = `Domain · ${Math.round(r)} m`; sizeEl.style.opacity = 1; sizeT = 1.2; };
  // What is being cast, for whoever makes the sound of it: which spell; whether one is being gathered to throw and how far;
  // whether one is being poured, where it lands, how wide it has spread there, whether that is water. And `heard` is
  // told of what happens at an instant (a thing thrown, a thing landing, a tree shaken).
  let heard = null;
  const cast = { key: 'fire', holding: false, charge: 0, pour: null, target: null, spread: 0, water: false };
  const lamp = (i, x, y, z, r, c, power) => { if (power > 0.004) lit = true; U.uLamp.value[i].set(x, y, z, r); U.uLampCol.value[i].set(c[0] * power, c[1] * power, c[2] * power); };

  // --- fire ---
  function throwFire(charge, hit) {
    heard?.('fireThrow', { charge });
    const big = charge, speed = 36 - 12 * big, to = tmp.copy(hit.point).sub(tip), far = to.length();
    const v = to.normalize().multiplyScalar(speed); v.y += (far / speed) * 1.6;
    bolts.push({ p: tip.clone(), v: v.clone(), life: 0, big });
    kick = 0.6 + 0.6 * big; cooldown = 0.25;
    for (let i = 0; i < 14; i++) fx.spawn({ kind: 1, x: tip.x, y: tip.y, z: tip.z, vx: dir.x * 6 + rnd(3), vy: dir.y * 6 + rnd(3), vz: dir.z * 6 + rnd(3), life: 0.3 + 0.3 * Math.random(), size: [0.03, 0.01], colour: [1, 0.6, 0.15], drag: 2 });
  }
  function burst(p, big) {
    const onWater = world.ground(p.x, p.z) < world.water, r = 1.5 + 2.3 * big;
    heard?.('fireBurst', { p, big, water: onWater });
    for (let i = 0, n = 70 + 150 * big; i < n; i++) {
      const a = Math.random() * 6.283, up = Math.random(), sp = (2 + 7 * Math.random()) * (1 + big);
      fx.spawn({ kind: 0, x: p.x + rnd(0.3), y: p.y + 0.2, z: p.z + rnd(0.3), vx: Math.cos(a) * sp * (1 - up * 0.6), vy: 1 + up * sp * 0.8, vz: Math.sin(a) * sp * (1 - up * 0.6), life: 0.35 + 0.55 * Math.random(), size: [0.5 + 0.6 * big, 1.0 + 1.3 * big], colour: [1, 1, 1], drag: 2.4 });
    }
    for (let i = 0, n = 40 + 90 * big; i < n; i++) { const a = Math.random() * 6.283, sp = 4 + 12 * Math.random(); fx.spawn({ kind: 1, x: p.x, y: p.y + 0.3, z: p.z, vx: Math.cos(a) * sp, vy: 3 + 9 * Math.random(), vz: Math.sin(a) * sp, life: 0.8 + 1.2 * Math.random(), size: [0.045, 0.012], colour: [1, 0.6, 0.15], grav: -9, drag: 0.6 }); }
    for (let i = 0, n = 7 + 9 * big; i < n; i++) fx.spawn({ kind: 2, x: p.x + rnd(r * 0.5), y: p.y + 0.6 + Math.random(), z: p.z + rnd(r * 0.5), vx: rnd(1.2), vy: 1.8 + 1.8 * Math.random(), vz: rnd(1.2), life: 2.6 + 2 * Math.random(), size: [0.9 + big, 3.2 + 2.4 * big], colour: onWater ? [0.9, 0.93, 1] : [0.1, 0.1, 0.13], alpha: onWater ? 0.5 : 0.5, wind: 1, drag: 0.5 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 0.8, z: p.z, life: 0.28, size: [2 + 2.5 * big, 5 + 7 * big], colour: [1, 0.86, 0.55], alpha: 0.7 });
    fx.spawn({ kind: 6, x: p.x, y: p.y + 1.2, z: p.z, life: 1.3, size: [3 + 3 * big, 6 + 7 * big], colour: [1, 0.4, 0.08], alpha: 0.16 });
    Object.assign(flash, { x: p.x, y: p.y + 1, z: p.z, power: 1, r: 10 + 10 * big, c: [2.2, 1.0, 0.3] });
    Object.assign(shock, { x: p.x, z: p.z, r: 3.5 + 5.5 * big, power: 1 });
    // what is built of blocks is torn open by it
    ruin?.blast(p, 1.7 + 2.1 * big, 1 + 0.9 * big);
    // it melts frost where it lands, and sets light to what will burn
    if (melt(p.x, p.z, r * 1.2) > 0) for (let i = 0; i < 10; i++) fx.spawn({ kind: 2, x: p.x + rnd(r), y: p.y + 0.5, z: p.z + rnd(r), vy: 2, life: 2, size: [0.8, 2.6], colour: [0.92, 0.95, 1], alpha: 0.4, wind: 0.6 });
    if (!onWater) fire.ignite(p.x, p.z, r, 0.6);
    for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree.clumps.some(([x, y, z, cr]) => Math.hypot(x - p.x, y - p.y, z - p.z) < cr + 0.6 + 1.5 * big)) { tree.frost = 0; fire.kindle(tree); world.treeChanged(tree); } }
  }
  /** Takes frost off the ground within r of a place. Says how much there was. */
  function melt(x, z, r) {
    const S = world.state; let had = 0;
    for (let j = Math.floor((z - r - S.z0) / S.cell); j <= (z + r - S.z0) / S.cell; j++) for (let i = Math.floor((x - r - S.x0) / S.cell); i <= (x + r - S.x0) / S.cell; i++) {
      if (i < 0 || j < 0 || i >= S.N || j >= S.N) continue;
      if (Math.hypot(S.x0 + (i + 0.5) * S.cell - x, S.z0 + (j + 0.5) * S.cell - z) < r) { had += S.data[(j * S.N + i) * 4 + 1]; S.data[(j * S.N + i) * 4 + 1] = 0; }
    }
    if (had) S.touch(Math.floor((x - r - S.x0) / S.cell), Math.floor((z - r - S.z0) / S.cell), Math.ceil((x + r - S.x0) / S.cell), Math.ceil((z + r - S.z0) / S.cell));
    return had;
  }

  // --- wind ---
  function throwWind(charge) {
    heard?.('windThrow', { charge });
    flat.set(dir.x, 0, dir.z).normalize();
    gusts.push({ x: walker.feet.x + flat.x * 1.5, z: walker.feet.z + flat.z * 1.5, dx: flat.x, dz: flat.z, t: 0, life: 1.1 + 0.8 * charge, wide: 4.5 + 4.5 * charge, speed: 22, hit: new Set() });
    kick = 0.5 + 0.5 * charge; cooldown = 0.3;
    for (let i = 0; i < 26; i++) fx.spawn({ kind: 5, x: tip.x + rnd(0.3), y: tip.y + rnd(0.3), z: tip.z + rnd(0.3), vx: dir.x * 26 + rnd(7), vy: dir.y * 26 + rnd(5), vz: dir.z * 26 + rnd(7), life: 0.22 + 0.15 * Math.random(), size: [0.012, 0.012], colour: [0.92, 1, 0.96], alpha: 0.5, rot: 30 + 30 * Math.random() });
  }

  const api = {
    get selected() { return selected; }, select,
    get cast() { return cast; }, set hear(fn) { heard = fn; },
    /** The other button (the right), held or not: with Zoltraak in hand, a press is the great one. */
    set alt(v) { altNow = Boolean(v); }, get alt() { return altNow; },
    /** What their lattice passes through is told this (the rival's ward flares): fn(centre, web). */
    set gridPassed(fn) { gridPassed = fn; },
    /** Where the circles written as a spell is cast are drawn (sigils.js). */
    set sigils(s) { sigils = s; },
    /** Sky Manipulation (sky.js). */
    set sky(s) { sky = s; }, get sky() { return sky; },
    /** Uro's domain (cloth.js): while it stands, Sky Manipulation's buttons, and the Domain's, draw in it. */
    set cloth(c) { cloth = c; }, get cloth() { return cloth; },
    /** The flying slashes (slash.js): the Cleave's other button. */
    set slashes(s) { slashes = s; }, get slashes() { return slashes; },
    /** Melee in hand (melee.js): the buttons are its, and no spell is cast. */
    set melee(v) { meleeOn = Boolean(v); }, get melee() { return meleeOn; },
    /** A number key (0 for 1) that goes to the stand's bar (guardian.js), not to its spell. */
    set taken(i) { taken = i; },
    /** The buttons as they are, whatever is in hand: { down, alt }. */
    get buttons() { return raw; },
    /** How long each spell on the bar has yet to wait, and how long it waits in all: [left, of]. */
    get cools() { return SPELLS.map((s) => [cd[s.key] ?? 0, COOL[s.key] ?? 1]); },
    /** The same of one, by its name (the other button's too, and the stand's stop, which is Time's): [left, of]. */
    wait(key) { return [cd[key] ?? 0, COOL[key] ?? 1]; },
    /** Limitless in hand: what of it waits, said under its name. */
    get limitless() { const w = (v) => (v > 0.4 ? `${Math.ceil(v)} s` : 'ready'); return `Blue ${lim.lHeld ? `${Math.round(lim.far)} m` : w(cd.blue ?? 0)} \u00b7 Red ${w(cd.redshot ?? 0)}`; },
    /** The spells carried, by key. */
    get bar() { return bar; },
    /** Mahoraga's spell, while he is theirs and has his own key after the nine; else -1. */
    get ally() { return ally(); },
    /** His wheel carried (burden.js), likewise: its place in the list while it has the key after his, or -1. */
    get shared() { return shared(); },
    step,
    adjust(delta, stepDir = 0) {
      if (meleeOn) return false;
      if (SPELLS[selected]?.key === 'limitless' && lim.lOn && down && lim.lHeld && delta) {
        lim.far = Math.max(6, Math.min(80, lim.far - delta * 12));
        return true;
      }
      if (SPELLS[selected]?.key === 'domain' && domain && (domain.phase === 'idle' || domain.phase === 'choose') && stepDir) {
        domain.size = domain.size - stepDir * 3;
        sizeShow(domain.size);
        return true;
      }
      return false;
    },
    /** Puts a spell on a key. One already carried changes places with what was there. */
    carry(slot, i) {
      if (!(slot >= 0 && slot < bar.length && i >= 0 && i < SPELLS.length) || bar[slot] === i) return;
      const from = bar.indexOf(i);
      if (from >= 0) bar[from] = bar[slot];
      bar[slot] = i;
      onBar?.(bar);
    },
    press() { down = true; }, release() { down = fourHeld = false; downCode = null; },
    get busy() { return bolts.length + gusts.length; },
    /** What is in the air: the fire bolts ({ p, v }) and the gusts ({ x, z, dx, dz, wide }), for whoever would get out of their way. */
    get bolts() { return bolts; }, get gusts() { return gusts; },
    /** Something has struck a bolt out of its way: it goes off that way (Mahoraga's blade). */
    turnAside(b, way) { const i = bolts.indexOf(b); if (i < 0) return false; b.v.copy(way); b.life = Math.max(b.life ?? 0, 3.2); return true; },
    /** Whatever is being cast or is in the air comes to nothing (the world is being put back). */
    reset() { if (time && time.phase !== 'idle') time.end(); tWas = bWas = 'idle'; bolts.length = 0; gusts.length = 0; noon = false; zenith?.clear(); dooming = false; doom?.clear(); if (channel) { channel = false; blast.cancel(); } if (tether) { tether = false; hole.release(); } if (leash) { leash = false; twister.release(); } cleave?.clear(); grid?.clear(); giant?.clear(); purple?.clear(); gojo?.clear(); blueHeld = false; blueMoon?.clear(); earth?.clear(); sky?.clear(); domain?.clear(); barrier?.clear(); zoltraak?.clear(); mahoraga?.clear(); burden?.clear(); wasBurden.on = wasBurden.ward = false; lize?.clear(); king?.clear(); briar?.clear(); barrage?.clear(); down = false; hold = 0; cooldown = 0.4; flash.power = 0; shock.power = 0; },
    /** How bright the last burst still is to the eye, 0 to 1. */
    get glare() { return flash.power * flash.power * Math.max(0, 1 - Math.hypot(flash.x - camera.position.x, flash.z - camera.position.z) / 50); },
    blast, hole, twister, cleave, giant, purple, domain, zenith, doom, barrier, zoltraak, grid, gojo, barrage, burden,
    update(dt, realDt = dt) {
      const spell = SPELLS[selected], col = cols[selected];
      sizeT = Math.max(0, sizeT - realDt); if (sizeEl && sizeT <= 0) sizeEl.style.opacity = 0;
      // (a spell that is waiting does not start, though one already begun goes on; with the melee in hand, none does)
      const rawDown = down, rawAlt = altNow; raw.down = down; raw.alt = altNow;
      if (cloth) cloth.armed = false;
      for (const k in cd) cd[k] = Math.max(0, cd[k] - realDt);
      const busyNow = blueHeld || dooming || Boolean(sky?.grabbing) || Boolean(sky?.charging) || Boolean(earth?.drawing) || (spell.key === 'zoltraak' && zoltraak && zoltraak.phase !== 'idle') || (spell.key === 'cleave' && cleave && cleave.phase !== 'idle') || (spell.key === 'barrier' && barrier && barrier.phase !== 'idle') || (spell.key === 'domain' && domain && domain.phase !== 'idle') || (spell.key === 'purple' && purple && purple.phase === 'form') || (spell.key === 'time' && time && time.phase !== 'idle') || (spell.key === 'blue' && Boolean(gojo?.tracing));
      if (meleeOn || ((cd[spell.key] ?? 0) > 0 && !busyNow)) down = false;
      // (held or felled by Mahoraga, nothing is cast: but the words go on being said)
      if (mahoraga?.locked && !(spell.key === 'mahoraga' && mahoraga.phase === 'ritual')) down = false;
      if (lize?.locked || king?.locked || briar?.locked || carmilla?.locked) down = false;
      if (meleeOn || (ALT[spell.key] && (cd[ALT[spell.key]] ?? 0) > 0)) altNow = false;
      const before = { z: zoltraak?.phase, c: cleave?.phase, b: barrier?.phase, d: domain?.phase, t: time?.phase, e: Boolean(earth?.drawing), bo: Boolean(gojo?.blueOpen) };
      camera.getWorldDirection(dir);
      staff.tip(camera, tip);
      const hit = world.aim(camera.position, dir, 70), reach = spell.key === 'frost' ? 17 : 34;
      // (a block of the ruin may stand nearer than the ground or a tree)
      const block = ruin ? ruin.ray(camera.position, dir, hit.dist) : null;
      if (block !== null) { hit.point.copy(camera.position).addScaledVector(dir, block); hit.dist = block; hit.ground = hit.water = hit.none = false; hit.tree = null; }
      cooldown = Math.max(0, cooldown - dt);
      let power = 1, circle = 0, seal = 0, target = null;
      if (down && cooldown <= 0) hold += dt;
      const charge = Math.min(1, Math.max(0, (hold - 0.25) / 1.1));

      if (spell.key === 'time') {
        // Time: pressed it stops, held it is wound back, pressed again it is let go (time.js)
        time?.hold(down, realDt, walker.feet, tip);
        // (a bolt or a gust that was on its way when time was wound back is unmade)
        if (time?.phase === 'back') { bolts.length = 0; gusts.length = 0; noon = false; zenith?.clear(); dooming = false; doom?.clear(); purple?.clear(); gojo?.clear(); earth?.clear(); sky?.clear(); domain?.clear(); }
        hold = 0;
        // (the seal another spell left on the ground would stand there for as long as time did: it goes out)
        if (time && time.phase !== 'idle') { power = 1.6 + 0.5 * time.back; circle = 1; sealPower = Math.max(0, sealPower - realDt * 2.5); }
      } else if (spell.key === 'tornado') {
        if (down && cooldown <= 0 && (leash || !twister.busy)) {
          // where the staff points on the ground: it is called down there, and afterwards led toward there
          flat.set(dir.x, 0, dir.z).normalize();
          // (looking up at it, at the sky, leaves it where it is)
          const p = leash && hit.none ? tmp.copy(twister.base) : hit.none || hit.tree ? tmp.copy(camera.position).addScaledVector(flat, hit.tree ? hit.dist : 40) : tmp.copy(hit.point);
          if (!leash && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 16) { p.x = camera.position.x + flat.x * 16; p.z = camera.position.z + flat.z * 16; }
          p.y = Math.max(world.ground(p.x, p.z), world.water);
          if (!leash) { leash = true; twister.begin(p); }
          if (twister.steer(p, dt)) { twister.release(); leash = false; cooldown = 2.5; cd.tornado = COOL.tornado; }
        } else if (leash) { leash = false; twister.release(); cooldown = 2.5; cd.tornado = COOL.tornado; }
        // (its circle is on the ground from the first instant, and is gone once it has struck)
        if (leash) { power = 1.2 + 0.15 * Math.sin(U.uNow.value * 12); circle = 0.25; target = twister.base; seal = twister.mark; U.uSeal.value.z = 8; }
        hold = 0;
      } else if ((spell.key === 'sky' || spell.key === 'domain') && cloth?.live && sky) {
        // Uro's domain stands: Sky Manipulation at any distance. The left button takes the space where the look is,
        // and while it is held the mouse moves a cursor (the view still) that draws it out from there; let go, it is
        // sent on the way it was drawn. The other button is Thin Ice Breaker, as ever (cloth.js, sky.js `far`).
        cloth.armed = true; cloth.input(rawDown);
        const cdir = cloth.aimDir(V()), ch = world.aim(camera.position, cdir, 160), cb = ruin ? ruin.ray(camera.position, cdir, ch.dist) : null;
        const cat = cb !== null ? camera.position.clone().addScaledVector(cdir, cb) : !ch.none ? ch.point.clone() : camera.position.clone().addScaledVector(cdir, sky.far ? sky.farDist : 60);
        const was = sky.hold(rawDown, cat, realDt, true);
        if (was) kick = was === 'broken' ? 2 : 1.2;
        if (!sky.grabbing) { const at = !hit.none && hit.dist < 35 ? tmp.copy(hit.point).addScaledVector(dir, -1) : tmp.copy(camera.position).addScaledVector(dir, 16); if (sky.charge(rawAlt, at.clone(), realDt)) kick = 1.4 + sky.lastK; }
        if (sky.grabbing || sky.charging) { power = 1.3 + 1.0 * sky.k; circle = 0; }
        hold = 0;
      } else if (spell.key === 'sky' && sky) {
        // Sky Manipulation: held, the space where the look falls grabbed and drawn out; the other button, Thin Ice Breaker (sky.js)
        const at = !hit.none && hit.dist < 35 ? tmp.copy(hit.point).addScaledVector(dir, -1) : tmp.copy(camera.position).addScaledVector(dir, 16);
        const was = sky.hold(down, at, realDt);
        if (was) { cd.sky = COOL.sky; kick = was === 'broken' ? 2 : 1.2; }
        if (!sky.grabbing && sky.charge(altNow, at.clone(), realDt)) { kick = 1.4 + sky.lastK; cd.skybreak = COOL.skybreak; }
        // (its own way of being seen: no circle of runes about the staff)
        if (sky.grabbing || sky.charging) { power = 1.3 + 1.0 * sky.k; circle = 0; }
        hold = 0;
      } else if (spell.key === 'earth' && earth) {
        // Earth: held, circles written on the ground; let go, a pillar of rock out of each (earth.js)
        earth.hold(down && (cooldown <= 0 || earth.drawing), camera.position, dir);
        if (earth.drawing) { power = 1.3 + 0.9 * earth.charge; circle = 0.4 + 0.6 * earth.charge; }
        hold = 0;
      } else if (spell.key === 'limitless' && gojo) {
        // Limitless: Blue and Red in one, each button a click and a hold (gojo.js). The left is Blue: clicked, whoever is
        // fought is drawn to before them, or they to where they look; held, its greatest opens where they look, grows, is
        // carried after the look, and shuts on itself as it is let go. The right is Red: clicked, a light loosed far that
        // bursts where it strikes; held, a small light gathers at the staff as the world goes dark, and let go it throws
        // off all that is before them. Each of the four waits its own while.
        const TAP = 0.2, L = lim;
        gojo.guard(walker.feet);
        if (L.stepT >= 0) {
          // (drawn to where they looked: all but at once)
          L.stepT += dt / 0.13;
          const u = Math.min(1, L.stepT), e = 1 - (1 - u) * (1 - u);
          walker.feet.lerpVectors(L.from, L.to, e); walker.feet.y = Math.max(walker.feet.y, world.ground(walker.feet.x, walker.feet.z)); walker.vel.set(0, 0, 0);
          if (u >= 1) { walker.vel.copy(L.to).sub(L.from).normalize().multiplyScalar(6); walker.grounded = false; L.stepT = -1; }
        }
        // (where Blue is put: where the look meets something, or some way out along it; never under the land, and held, never nearer than ten metres;
        // once it is open, as far out along the look as the wheel has put it, six metres to eighty)
        const at = !hit.none && hit.dist < 60 ? tmp.copy(hit.point).addScaledVector(dir, -2.6) : tmp.copy(camera.position).addScaledVector(dir, 26);
        if (L.lHeld) at.copy(camera.position).addScaledVector(dir, L.far); else if (camera.position.distanceTo(at) < 10) at.copy(camera.position).addScaledVector(dir, 10);
        at.y = Math.max(at.y, Math.max(world.ground(at.x, at.z), world.water) + 2.8);
        // ---- the left button: Blue ----
        if (down && !downWas) { L.l = 0; L.lOn = true; L.lEnd = false; }
        if (down && L.lOn) {
          L.l += realDt;
          if (!L.lHeld && L.l >= TAP && (cd.blue ?? 0) <= 0 && !gojo.blueOpen) { gojo.blue(at); L.lHeld = true; L.far = camera.position.distanceTo(at); kick = 1.2; }
          if (L.lHeld && (!gojo.blueOpen || !gojo.feed(at, dt))) L.lEnd = true;
          if (L.lHeld) kick = Math.max(kick, 0.5 * gojo.blueK * (0.55 + 0.45 * Math.sin(U.uNow.value * 53) * Math.sin(U.uNow.value * 37)));
        }
        if (L.lOn && (!down || L.lEnd)) {
          if (L.lHeld) { const k = Math.max(0, gojo.implode()); cd.blue = COOL.blue * (0.5 + 0.5 * k); kick = Math.max(kick, 1.4 + 0.8 * k); }
          else if (L.l < TAP && (cd.bluestep ?? 0) <= 0) {
            const fl = Math.hypot(dir.x, dir.z) || 1, f = walker.feet;
            L.a.set(f.x + (dir.x / fl) * 3.4, f.y + 1.1, f.z + (dir.z / fl) * 3.4);
            if (!hit.none && hit.dist < 60) L.b.copy(hit.point); else L.b.copy(camera.position).addScaledVector(dir, 24);
            L.b.y = Math.max(L.b.y, world.ground(L.b.x, L.b.z) + 1.2);
            if (gojo.tug(L.b, L.a, camera.position)) { cd.bluestep = COOL.bluestep; kick = Math.max(kick, 1); }
            else {
              const far = Math.min(22, (hit.none ? 22 : f.distanceTo(hit.point)) - 1.6);
              if (far > 3) {
                L.from.copy(f); L.to.copy(f).addScaledVector(dir, far); L.to.y = Math.max(L.to.y, world.ground(L.to.x, L.to.z));
                L.stepT = 0; cd.bluestep = COOL.bluestep; kick = Math.max(kick, 1.2);
                gojo.step(L.a.copy(L.from).setY(L.from.y + 1.1), L.b.copy(L.to).setY(L.to.y + 1.1));
              }
            }
          }
          L.lOn = L.lHeld = L.lEnd = false;
        }
        // ---- the right button: Red ----
        if (altNow && !altWas) { L.r = 0; L.rOn = true; }
        let gk = 0;
        if (altNow && L.rOn) {
          L.r += realDt;
          if (L.r >= TAP && (cd.redshot ?? 0) <= 0) { L.rHeld = true; gk = Math.min(1, (L.r - TAP) / 1.5); gojo.gather(tip, gk); kick = Math.max(kick, (0.25 + 0.75 * gk) * (0.6 + 0.4 * Math.sin(U.uNow.value * 61))); }
        }
        if (L.rOn && !altNow) {
          if (L.rHeld) {
            // (held and let go: all of it at once, before them, from the hand)
            const k = Math.min(1, Math.max(0.04, (L.r - TAP) / 1.5));
            if (gojo.burst(camera.position, dir, k)) { kick = Math.max(kick, 1.6 + 1.6 * k); cd.redshot = COOL.redshot * (0.4 + 0.6 * k); }
          } else if ((cd.red ?? 0) <= 0) {
            // (clicked: its light loosed far along the look)
            if (hit.none) L.c.copy(camera.position).addScaledVector(dir, 200); else L.c.copy(hit.point);
            if (gojo.shoot(tip, L.c.sub(tip), 0)) { kick = Math.max(kick, 1); cd.red = COOL.red; }
          }
          L.rOn = L.rHeld = false;
        }
        power = 1.3 + (gojo.blueOpen ? 0.5 + 1.2 * gojo.blueK : 0) + 1.4 * gk; circle = L.lHeld ? 0.3 + 0.7 * gojo.blueK : gk > 0 ? 0.3 + 0.7 * gk : 0.3;
        hold = 0;
      } else if (spell.key === 'cleave' && cleave) {
        // The Cleave: held, the staff draws its line across the view; let go, everything it crossed is cut (cleave.js)
        // (the other button, while no line is out: a lattice of cuts, thrown: grid.js)
        // (the other button: a flying slash, sent off from before them along the look, at a slant of its own)
        // (the other button, held, while no line is out: a barrage of black cuts on what is aimed at, faster and faster: barrage.js)
        if (barrage) { barrage.hold(altNow && cleave.phase === 'idle', realDt, camera.position, dir, hit.none ? null : hit.point); if (barrage.on) { power = 1.8; circle = 0.6; kick = Math.max(kick, 0.5); } }
        else if (slashes && altNow && !altWas && cleave.phase === 'idle') { cd.slash = COOL.slash; camera.getWorldDirection(tmp); slashes.fire(camera.position.clone().addScaledVector(tmp, 3.5), tmp.clone(), (Math.random() - 0.5) * 1.4, 'me'); kick = 1.2; }
        const was = cleave.phase;
        cleave.hold(down && (cooldown <= 0 || cleave.phase !== 'idle'), camera.position, dir);
        if (cleave.phase === 'aim') { power = 1.1; circle = 0.25; }
        else if (cleave.phase === 'draw') {
          power = 1.1 + 0.8 * cleave.charge; circle = 0.3 + 0.7 * cleave.charge;
          // (light gathers at the staff's head as it draws, and is drawn out along the way it is swept)
          const n = 30 * realDt;
          for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 3, x: tip.x + rnd(0.04), y: tip.y + rnd(0.04), z: tip.z + rnd(0.04), vx: rnd(0.3), vy: rnd(0.3), vz: rnd(0.3), life: 0.25 + 0.2 * Math.random(), size: [0.06, 0.02], colour: [1, 0.95, 0.8] });
        } else if (cleave.phase === 'strike') { power = 1.6; circle = 1; }
        if (was === 'draw' && cleave.phase === 'strike') kick = 1.5;
        hold = 0;
      } else if (spell.key === 'zoltraak' && zoltraak) {
        // Zoltraak: held, the look writes circles in the air; let go, they fire, one after another (zoltraak.js)
        if (altNow && !altWas && zoltraak.phase === 'idle') zoltraak.great();
        zoltraak.hold(down && (cooldown <= 0 || zoltraak.phase === 'draw'), realDt);
        if (zoltraak.phase === 'draw') { power = 1.4 + 0.9 * zoltraak.charge; circle = 0.5 + 0.5 * zoltraak.charge; }
        else if (zoltraak.phase === 'fire') { power = 2.4; circle = 1; kick = Math.max(kick, 0.5); }
        else if (zoltraak.phase === 'great') { power = 2 + 1.5 * zoltraak.charge; circle = 1; }
        hold = 0;
      } else if (spell.key === 'barrier' && barrier) {
        // Defensive Magic: held, a ward of hexagons of light stands before them and turns as they look; let go, it stands where it was (barrier.js)
        barrier.hold(down && (cooldown <= 0 || barrier.phase !== 'idle'), realDt, { eye: V(walker.feet.x, walker.feet.y + 1.4, walker.feet.z), quat: camera.quaternion });
        // (the other button: a small sphere of cells round them, that goes with them)
        if (altNow && !altWas && barrier.sphere(V(walker.feet.x, walker.feet.y + 1.1, walker.feet.z))) { kick = Math.max(kick, 0.6); cd.sphere = COOL.sphere; }
        if (barrier.phase !== 'idle') { power = 1.4 + 0.8 * barrier.charge; circle = 0.5 + 0.5 * barrier.charge; }
        hold = 0;
      } else if (spell.key === 'domain' && domain) {
        // Domain Expansion: held, it waits for another spell's key to say whose domain (domain.js)
        domain.hold(domain.phase === 'live' && domain.kind === 'cosmos' ? rawDown : down && cooldown <= 0, walker.feet, dt);
        // (its size being chosen: its circle on the ground, as wide as it will be)
        if (fourHeld && domain.phase === 'idle') { power = 1.4; circle = 0.4; target = walker.feet; seal = 0.7; U.uSeal.value.z = domain.size; }
        if (domain.phase === 'choose') { power = 1.6 + 0.4 * Math.sin(U.uNow.value * 9); circle = 1; target = domain.centre; seal = 1; U.uSeal.value.z = 2.6; }
        // (the Firmament writes its own chart, from the instant the Shrine's seal is taken away)
        else if (domain.kind === 'cosmos') seal = 0;
        else if (domain.phase === 'hush' || domain.phase === 'rise' || domain.phase === 'live' || domain.phase === 'finale') { power = 2.4; circle = 1; target = domain.centre; seal = 1; U.uSeal.value.z = domain.radius; kick = Math.max(kick, domain.phase === 'rise' ? 1.2 : 0); }
        hold = 0;
      } else if (spell.key === 'purple' && purple) {
        // Hollow Purple, as Oddava made it: held, Draw and Spurn are made and brought together; let go once they are one,
        // it is thrown; held on, its four lines are said, and it is more (lance.js)
        purple.hold(down && (cooldown <= 0 || purple.phase === 'form'), dt, realDt, camera.position, dir, tip);
        if (purple.phase === 'form') { const c = purple.charge; power = 1.3 + 1.2 * c + 0.8 * purple.chanted; circle = 0.3 + 0.7 * c; }
        if (purple.phase === 'fly') { power = 2.2; circle = 1; }
        if (purple.fired) { kick = 1.8; cooldown = 1.2; cd.purple = COOL.purple; }
        hold = 0;
      } else if (spell.key === 'mahoraga' && mahoraga) {
        // Mahoraga: held, the words are said; tamed and at their side, a press sends him where the staff points (mahoraga.js)
        // (tamed, the other button turns him from at your side to the ritual, untamed, and back: whatever key he is on)
        if (altNow && !altWas && !down) mahoraga.toggle();
        mahoraga.hold(down && (cooldown <= 0 || mahoraga.phase === 'ritual' || mahoraga.phase === 'ally'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (mahoraga.phase === 'ritual') { const c = mahoraga.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        if (mahoraga.phase === 'ally' && down) { power = 1.6; circle = 0.6; if (!hit.none) { target = hit.point; seal = 0.8; U.uSeal.value.z = 4; } }
        hold = 0;
      } else if (spell.key === 'burden' && burden) {
        // Shared Burden: a press takes up Mahoraga's wheel, and a press lays it down; the other button, held, has him stand
        // before their look as their protector, for as long as it is held (burden.js). The wheel
        // is not laid down for another spell being taken in hand; the protector is let go.
        if (down && !downWas) { if (burden.on) burden.end(); else if (burden.begin()) kick = 0.5; }
        if (altNow && !altWas && burden.ward()) kick = 0.6;
        if (burden.on) { power = 1.3; circle = 0.5; }
        hold = 0;
      } else if (spell.key === 'lize' && lize) {
        // Lize: held, the words are said; at the last, she is called (lize.js)
        lize.hold(down && (cooldown <= 0 || lize.phase === 'ritual'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (lize.phase === 'ritual') { const c = lize.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        hold = 0;
      } else if (spell.key === 'briar' && briar) {
        // the Penitent: held, the words are said; at the last, he is called (penitent.js)
        briar.hold(down && (cooldown <= 0 || briar.phase === 'ritual'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (briar.phase === 'ritual') { const c = briar.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        hold = 0;
      } else if (spell.key === 'carmilla' && carmilla) {
        // Carmilla: held, the words are said; at the last, she is called (carmilla.js)
        carmilla.hold(down && (cooldown <= 0 || carmilla.phase === 'ritual'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (carmilla.phase === 'ritual') { const c = carmilla.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        hold = 0;
      } else if (spell.key === 'king' && king) {
        // Gilgamesh: held, the words are said; at the last, he is called (king.js)
        king.hold(down && (cooldown <= 0 || king.phase === 'ritual'), dt, realDt, walker.feet, walker.yaw, hit.none ? null : hit.point);
        if (king.phase === 'ritual') { const c = king.charge; power = 1.1 + 1.2 * c; circle = 0.3 + 0.7 * c; target = walker.feet; seal = 0.4 + 0.6 * c; U.uSeal.value.z = 1.6 + 4 * c; }
        hold = 0;
      } else if (spell.key === 'zenith' && zenith) {
        // Zenith: held, a sun grows over the staff and they are carried up with it; let go, it is thrown where they look (zenith.js)
        if (down && cooldown <= 0 && (noon || !zenith.busy)) {
          if (!noon) { noon = true; zenith.begin(walker); }
          if (zenith.hold(dt)) { zenith.release(); noon = false; cooldown = 3; cd.zenith = COOL.zenith; }
        } else if (noon) { noon = false; zenith.release(); cooldown = 3; cd.zenith = COOL.zenith; }
        if (noon) {
          const h = zenith.heat; power = 1.4 + 1.5 * h + 0.25 * Math.sin(U.uNow.value * 23); circle = 0.3 + 0.7 * h;
          // (its circle is on the ground where it will go, as wide as what it will burn)
          if (zenith.aiming) { target = zenith.aim; seal = 0.45 + 0.55 * h; U.uSeal.value.z = zenith.reach; }
        }
        if (zenith.kick > 0) kick = Math.max(kick, 1.7 * zenith.kick);
        hold = 0;
      } else if (spell.key === 'doom' && doom) {
        // Doom: held, a red hole stands open in the sky over the place looked at when it was begun, and takes what is
        // under it; let go (or held to its end), it shuts and throws it back (doom.js). Then it waits.
        if (down && cooldown <= 0 && (dooming || !doom.busy)) {
          // (over the place looked at; looking at the sky, over the ground a way off before them)
          if (!dooming) { dooming = doom.begin(hit.none ? tmp.set(camera.position.x + dir.x * 45, 0, camera.position.z + dir.z * 45) : hit.point); if (dooming) kick = 1.3; }
          else if (doom.hold(dt)) { doom.release(); dooming = false; cd.doom = COOL.doom; }
        } else if (dooming) { dooming = false; doom.release(); cd.doom = COOL.doom; }
        if (dooming) {
          const h = doom.heat; power = 1.5 + 1.3 * h + 0.2 * Math.sin(U.uNow.value * 19); circle = 0.4 + 0.6 * h;
          target = doom.ground; seal = 0.5 + 0.5 * h; U.uSeal.value.z = doom.reach;
          kick = Math.max(kick, 0.2 + 0.35 * h * (0.6 + 0.4 * Math.sin(U.uNow.value * 41)));
        }
        if (doom.kick > 0) kick = Math.max(kick, 1.5 * doom.kick);
        hold = 0;
      } else if (spell.key === 'colossus' && giant) {
        // The Colossus: held, a giant is written behind them and raises his staff as they do; let go, his comes down (giant.js)
        giant.hold(down && (cooldown <= 0 || giant.busy), walker.feet, walker.yaw);
        if (giant.charge > 0) { power = 1.3 + 1.3 * giant.charge; circle = 0.35 + 0.65 * giant.charge; }
        if (giant.aiming) { target = giant.aim; seal = 0.4 + 0.6 * giant.charge; U.uSeal.value.z = 5.5; }
        if (giant.kick > 1.5) { kick = 1.7; cooldown = 3.2; }
        if (giant.phase === 'strike') { power = 2.6; circle = 1; }
        hold = 0;
      } else if (spell.key === 'singularity') {
        if (down && cooldown <= 0 && (tether || !hole.busy)) {
          if (!tether) {
            // over the place aimed at (never nearer than twenty-two metres)
            flat.set(dir.x, 0, dir.z).normalize();
            const p = hit.none ? tmp.copy(camera.position).addScaledVector(flat, 40) : tmp.copy(hit.point);
            if (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 22) { p.x = camera.position.x + flat.x * 22; p.z = camera.position.z + flat.z * 22; }
            p.y = Math.max(world.ground(p.x, p.z), world.water);
            tether = true; hole.begin(p, camera.position);
          }
          if (hole.hold(dt)) { hole.release(); tether = false; cooldown = 3; kick = 1.3; cd.singularity = COOL.singularity; }
        } else if (tether) { tether = false; hole.release(); cooldown = 3; kick = 1.3; cd.singularity = COOL.singularity; }
        if (tether) { power = 1.5 + 0.2 * Math.sin(U.uNow.value * 16); circle = 0.3; target = hole.ground; seal = hole.power; U.uSeal.value.z = 6 + 2.6 * hole.radius; }
        hold = 0;
      } else if (spell.key === 'explosion') {
        if (down && cooldown <= 0 && !blast.busy) {
          if (!channel) {
            // over the place aimed at (never nearer than sixteen metres: it is not a thing to stand under)
            flat.set(dir.x, 0, dir.z).normalize();
            const p = hit.none ? tmp.copy(camera.position).addScaledVector(flat, 45) : tmp.copy(hit.point);
            if (Math.hypot(p.x - camera.position.x, p.z - camera.position.z) < 16) { p.x = camera.position.x + flat.x * 16; p.z = camera.position.z + flat.z * 16; }
            p.y = Math.max(world.ground(p.x, p.z), world.water);
            channel = true; blast.begin(p);
          }
          if (blast.gather(dt)) { blast.fire(); channel = false; cooldown = 2.5; kick = 1.6; cd.explosion = COOL.explosion; }
        } else if (channel) { channel = false; blast.cancel(); }
        if (blast.charge > 0) { power = 2.4 + 0.4 * Math.sin(U.uNow.value * 18); circle = 0.4 + 0.6 * blast.charge; target = blast.centre; seal = blast.charge; U.uSeal.value.z = 4 + 8 * blast.charge; }
        hold = 0;
      } else if (!spell.pour) {
        // gathered while the button is held, and thrown when it is let go
        if (down && cooldown <= 0) {
          power = 1.3 + 1.7 * charge; circle = 0.35 + 0.65 * charge;
          if (spell.key === 'fire') {
            const n = (24 + 50 * charge) * dt;
            for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: tip.x + rnd(0.05), y: tip.y - 0.03, z: tip.z + rnd(0.05), vx: rnd(0.12), vy: 0.2 + 0.3 * Math.random(), vz: rnd(0.12), life: 0.2 + 0.18 * Math.random(), size: [0.022 + 0.04 * charge, 0.04 + 0.055 * charge], colour: [1, 1, 1], alpha: 0.9 });
            if (hit.ground && !hit.water) { seal = 0.5 + 0.5 * charge; target = hit.point; U.uSeal.value.z = 1.5 + 3.4 * charge; }
          } else {
            const n = 40 * dt * (0.4 + charge);
            for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = 0.05 + 0.05 * Math.random(); fx.spawn({ kind: 5, x: tip.x + Math.cos(a) * r, y: tip.y + rnd(0.05), z: tip.z + Math.sin(a) * r, vx: -Math.sin(a) * 0.5, vy: rnd(0.1), vz: Math.cos(a) * 0.5, life: 0.3, size: [0.004, 0.004], colour: [0.9, 1, 0.95], alpha: 0.5 }); }
          }
        } else if (hold > 0) {
          if (spell.key === 'fire') throwFire(charge, hit); else throwWind(charge);
          cd[spell.key] = COOL[spell.key] ?? 2;
          hold = 0;
        }
      } else if (down) {
        power = 2.2 + 0.3 * Math.sin(U.uNow.value * 14); circle = 0.7;
        if (!hit.none && hit.dist < reach) { target = hit.point; seal = 1; U.uSeal.value.z = spell.key === 'frost' ? 3.1 : 3.4; }
        if (spell.key === 'frost') {
          // Cold streams from the staff to the place in lines that show against anything, with ice in it. Where it
          // lands it rolls outward along the ground, and the frost spreads from there for as long as it is poured.
          const far = Math.min(hit.dist, reach), spread = 1.2 + 4.3 * (1 - Math.exp(-hold * 0.55)), n = 200 * dt;
          for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
            const sp = 16 + 6 * Math.random(), wide = sp * 0.055, pick = Math.random(), life = Math.min(1.1, far / sp);
            const vx = dir.x * sp + rnd(wide), vy = dir.y * sp + rnd(wide), vz = dir.z * sp + rnd(wide);
            if (pick < 0.36) fx.spawn({ kind: 1, x: tip.x, y: tip.y, z: tip.z, vx, vy, vz, life, size: [0.03, 0.06], colour: Math.random() < 0.5 ? [0.3, 0.72, 1] : [0.75, 0.95, 1] });
            else if (pick < 0.6) fx.spawn({ kind: 3, x: tip.x, y: tip.y, z: tip.z, vx: vx * 0.95, vy: vy * 0.95, vz: vz * 0.95, life, size: [0.05, 0.11], colour: [0.85, 0.97, 1], drag: 0.1 });
            else if (pick < 0.8) fx.spawn({ kind: 6, x: tip.x, y: tip.y, z: tip.z, vx, vy, vz, life, size: [0.12, 0.75], colour: [0.25, 0.65, 1], alpha: 0.2 });
            else fx.spawn({ kind: 2, x: tip.x, y: tip.y, z: tip.z, vx, vy, vz, life: Math.min(0.9, far / sp), size: [0.07, 0.8], colour: [0.42, 0.66, 1], alpha: 0.3, drag: 0.2 });
          }
          if (target) {
            U.uSeal.value.z = spread;
            const floor = (x, z) => Math.max(world.ground(x, z), world.water);
            world.mark(target.x, target.z, spread, 1, dt * 1.3);
            if (fire.quench(target.x, target.z, spread * 0.9)) for (let i = 0; i < 3; i++) fx.spawn({ kind: 2, x: target.x + rnd(1.5), y: target.y + 0.4, z: target.z + rnd(1.5), vy: 2.2, life: 1.8, size: [0.6, 2.2], colour: [0.92, 0.95, 1], alpha: 0.4, wind: 0.5 });
            // cold rolling outward over the ground from where it lands: mist that keeps low, and lines of it
            const n2 = 46 * dt;
            for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) {
              const a = Math.random() * 6.283, r = spread * 0.2 * Math.random(), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, sp = 2.4 + 3 * Math.random();
              fx.spawn({ kind: 2, x, y: floor(x, z) + 0.2, z, vx: Math.cos(a) * sp, vy: 0.15, vz: Math.sin(a) * sp, life: 0.8 + 0.6 * Math.random(), size: [0.25, 1.0], colour: [0.48, 0.7, 1], alpha: 0.2, drag: 0.9 });
            }
            const n3 = 34 * dt;
            for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) {
              const a = Math.random() * 6.283, r = spread * 0.12, x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, sp = 6 + 3 * Math.random();
              fx.spawn({ kind: 5, x, y: floor(x, z) + 0.14, z, vx: Math.cos(a) * sp, vy: 0, vz: Math.sin(a) * sp, life: Math.min(1.1, (spread * 0.9) / sp), size: [0.012, 0.012], colour: [0.35, 0.78, 1], alpha: 0.8, rot: 14 + 12 * Math.random() });
            }
            // and crystals glinting where the frost has just reached
            const n4 = 40 * dt;
            for (let q = Math.floor(n4) + (Math.random() < n4 % 1 ? 1 : 0); q > 0; q--) { const a = Math.random() * 6.283, r = spread * (0.75 + 0.25 * Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r; fx.spawn({ kind: 3, x, y: floor(x, z) + 0.1 + 0.4 * Math.random(), z, vy: 0.5, life: 0.6, size: [0.07, 0.02], colour: [0.8, 0.95, 1] }); }
            for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree === hit.tree || Math.hypot(tree.x - target.x, tree.z - target.z) < spread * 0.7) { tree.frost = Math.min(1, tree.frost + dt * (tree === hit.tree ? 0.7 : 0.35)); if (tree.frost > 0.4) tree.burning = 0; world.treeChanged(tree); } }
          }
        } else {
          // Growth: a stream of green and gold light arcs from the staff to the place, with leaves and petals borne
          // on it. Where it lands light wells up out of the ground, leaves wind upward round it, and the meadow
          // comes back, and more than back, in a ring that widens for as long as it is poured.
          if (target) {
            const far = tmp.copy(target).sub(tip).length(), spread = 1.4 + 4.4 * (1 - Math.exp(-hold * 0.5)), G = 7, n = 150 * dt;
            const PETALS = [[1, 0.55, 0.75], [1, 0.97, 0.9], [1, 0.85, 0.3], [0.35, 0.72, 0.16], [0.5, 0.82, 0.2]];
            U.uSeal.value.z = spread;
            for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) {
              // (lobbed, so that it arcs over and comes down on the place)
              const sp = 13 + 4 * Math.random(), T = far / sp, pick = Math.random(), c = Math.random() < 0.35 ? [1, 0.88, 0.4] : [0.45, 1, 0.3];
              const o = { x: tip.x, y: tip.y, z: tip.z, vx: (target.x - tip.x) / T + rnd(0.7), vy: (target.y - tip.y) / T + 0.5 * G * T + rnd(0.7), vz: (target.z - tip.z) / T + rnd(0.7), life: T, grav: -G };
              if (pick < 0.34) fx.spawn({ ...o, kind: 1, size: [0.03, 0.06], colour: c });
              else if (pick < 0.58) fx.spawn({ ...o, kind: 3, size: [0.05, 0.1], colour: c });
              else if (pick < 0.78) fx.spawn({ ...o, kind: 6, size: [0.1, 0.6], colour: [0.35, 0.9, 0.25], alpha: 0.16 });
              else fx.spawn({ ...o, kind: 4, size: [0.012, 0.085], colour: PETALS[Math.floor(Math.random() * PETALS.length)], rot: Math.random() * 6.283, spin: rnd(9) });
            }
            const n2 = 150 * dt;
            for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) {
              const a = Math.random() * 6.283, r = spread * Math.sqrt(Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, y = world.ground(x, z), pick = Math.random();
              const c = Math.random() < 0.4 ? [1, 0.9, 0.45] : [0.5, 1, 0.35];
              // light welling up in motes and in wavering threads; leaves and petals winding upward round the place;
              // lines of it running out along the ground; and a glow over all
              if (pick < 0.3) fx.spawn({ kind: 3, x, y: y + 0.1, z, vx: rnd(0.2), vy: 0.8 + 1.8 * Math.random(), vz: rnd(0.2), life: 1 + Math.random(), size: [0.13, 0.04], colour: c });
              else if (pick < 0.5) fx.spawn({ kind: 5, x, y: y + 0.3, z, vx: rnd(0.3), vy: 2.2 + 1.5 * Math.random(), vz: rnd(0.3), life: 0.9 + 0.6 * Math.random(), size: [0.02, 0.02], colour: c, alpha: 0.7, rot: 22 + 16 * Math.random() });
              else if (pick < 0.78) fx.spawn({ kind: 4, x, y: y + 0.2, z, vx: -Math.sin(a) * 2.4 + rnd(0.4), vy: 0.9 + 1.8 * Math.random(), vz: Math.cos(a) * 2.4 + rnd(0.4), life: 1.4 + Math.random(), size: [0.1, 0.15], colour: PETALS[Math.floor(Math.random() * PETALS.length)], grav: -0.6, drag: 0.5, rot: Math.random() * 6.283, spin: rnd(8) });
              else if (pick < 0.9) { const sp = 4 + 2.5 * Math.random(), r0 = spread * 0.12; fx.spawn({ kind: 5, x: target.x + Math.cos(a) * r0, y: world.ground(target.x + Math.cos(a) * r0, target.z + Math.sin(a) * r0) + 0.16, z: target.z + Math.sin(a) * r0, vx: Math.cos(a) * sp, vy: 0, vz: Math.sin(a) * sp, life: Math.min(1.2, (spread * 0.9) / sp), size: [0.02, 0.02], colour: c, alpha: 0.8, rot: 12 + 10 * Math.random() }); }
              else fx.spawn({ kind: 6, x, y: y + 0.6, z, life: 1 + 0.6 * Math.random(), size: [1.0, 2.4], colour: [0.6, 1, 0.3], alpha: 0.09 });
            }
            // where it has just reached, the flowers come out: a puff of petals and a wink of light at the edge of it
            const n3 = 22 * dt;
            for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) {
              const a = Math.random() * 6.283, r = spread * (0.8 + 0.2 * Math.random()), x = target.x + Math.cos(a) * r, z = target.z + Math.sin(a) * r, y = world.ground(x, z), petal = PETALS[Math.floor(Math.random() * 3)];
              fx.spawn({ kind: 3, x, y: y + 0.35, z, life: 0.4, size: [0.3, 0.08], colour: [1, 0.95, 0.6] });
              for (let k = 0; k < 6; k++) fx.spawn({ kind: 4, x, y: y + 0.35, z, vx: rnd(1.3), vy: 1.4 + 1.6 * Math.random(), vz: rnd(1.3), life: 0.9 + 0.6 * Math.random(), size: [0.07, 0.1], colour: petal, grav: -4, drag: 0.6, rot: Math.random() * 6.283, spin: rnd(10) });
            }
            melt(target.x, target.z, spread * 0.9 * Math.min(1, hold));
            fire.regrow(target.x, target.z, spread, dt * 0.9);
            world.mark(target.x, target.z, spread, 3, dt * 0.7);
            for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree === hit.tree || Math.hypot(tree.x - target.x, tree.z - target.z) < spread * 0.8) { if (tree.burning <= 0) tree.burnt = Math.max(0, tree.burnt - dt * 0.3); tree.frost = Math.max(0, tree.frost - dt * 0.6); world.treeChanged(tree); } }
          }
        }
        hold += 0;
      } else hold = 0;

      // (what was let go this frame starts to wait)
      if (before.z === 'draw' && zoltraak?.phase === 'fire') cd.zoltraak = COOL.zoltraak;
      if (before.z !== 'great' && zoltraak?.phase === 'great') cd.great = COOL.great;
      if (before.c === 'draw' && cleave?.phase === 'strike') cd.cleave = COOL.cleave;
      // (the ward and time are let go by more than the button: held too long, broken, another spell taken up, time gone
      // on of itself, the stand's own stop. So each is told by what it was when last looked at, not at this frame's start)
      { const b = barrier?.phase ?? 'idle'; if (bWas !== 'idle' && b === 'idle') cd.barrier = COOL.barrier; bWas = b; }
      if (before.d === 'choose' && domain && domain.phase !== 'choose' && domain.phase !== 'idle') cd.domain = COOL.domain;
      // (the brief Unlimited Void, let go at once: half the wait)
      if (domain?.takeHalf?.()) cd.domain = COOL.domain * 0.5;
      { const t = time?.phase ?? 'idle'; if (tWas !== 'idle' && t === 'idle') cd.time = COOL.time; tWas = t; if (time) time.shut = (cd.time ?? 0) > 0; }
      if (before.e && !earth?.drawing) cd.earth = COOL.earth;
      if (!before.bo && gojo?.blueOpen) cd.blue = COOL.blue;
      // (the wheel laid down, by whatever way: a press, he gone, they felled under it. It waits from then; told from one
      // frame to the next, so that no way of its ending is missed)
      if (burden) {
        if (wasBurden.on && !burden.on) cd.burden = COOL.burden; wasBurden.on = burden.on;
        // (the protector: his button let go, or another spell taken in hand, and he is let go; however his standing for
        // them ends, his time up, he brought down, they felled, its wait is from then)
        if (burden.warding > 0 && (spell.key !== 'burden' || !rawAlt)) burden.unward();
        const w = burden.warding > 0; if (wasBurden.ward && !w) cd.ward = COOL.ward; wasBurden.ward = w;
      }
      altWas = altNow; downWas = down;
      cast.key = spell.key; cast.holding = (spell.key === 'fire' || spell.key === 'wind') && down && cooldown <= 0; cast.charge = cast.holding ? charge : 0;
      cast.pour = spell.pour && down ? spell.key : null; cast.target = cast.pour && target ? target : null;
      cast.spread = spell.key === 'frost' ? 1.2 + 4.3 * (1 - Math.exp(-hold * 0.55)) : 1.4 + 4.4 * (1 - Math.exp(-hold * 0.5));
      cast.water = Boolean(cast.target) && world.ground(target.x, target.z) < world.water;

      // --- what has been thrown ---
      let carried = null;
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.life += dt; b.v.y -= 3.2 * dt; b.p.addScaledVector(b.v, dt);
        const n = (130 + 150 * b.big) * dt;
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) fx.spawn({ kind: 0, x: b.p.x + rnd(0.1 + 0.2 * b.big), y: b.p.y + rnd(0.1 + 0.2 * b.big), z: b.p.z + rnd(0.1 + 0.2 * b.big), vx: b.v.x * 0.12 + rnd(0.6), vy: b.v.y * 0.12 + 0.8, vz: b.v.z * 0.12 + rnd(0.6), life: 0.22 + 0.25 * Math.random(), size: [(0.13 + 0.2 * b.big) * Math.min(1, 0.25 + b.life * 3), (0.24 + 0.34 * b.big) * Math.min(1, 0.25 + b.life * 3)], colour: [1, 1, 1], rot: Math.random() * 6.283 });
        fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: b.v.x, vy: b.v.y, vz: b.v.z, life: 0.05, size: [(0.12 + 0.14 * b.big) * Math.min(1, 0.2 + b.life * 3), 0.1 + 0.1 * b.big], colour: [1, 0.72, 0.3], alpha: 0.9 });
        fx.spawn({ kind: 6, x: b.p.x, y: b.p.y, z: b.p.z, life: 0.07, size: [0.6 + 0.6 * b.big, 0.6 + 0.6 * b.big], colour: [1, 0.5, 0.12], alpha: 0.16 });
        if (Math.random() < 20 * dt) fx.spawn({ kind: 1, x: b.p.x, y: b.p.y, z: b.p.z, vx: rnd(3), vy: rnd(3), vz: rnd(3), life: 0.5 + 0.5 * Math.random(), size: [0.035, 0.01], colour: [1, 0.6, 0.15], grav: -4, drag: 1 });
        if (Math.random() < 14 * dt) fx.spawn({ kind: 2, x: b.p.x, y: b.p.y, z: b.p.z, life: 1.1, size: [0.25, 1.1 + b.big], colour: [0.12, 0.12, 0.15], alpha: 0.3, vy: 0.6 });
        carried = b;
        const floor = Math.max(world.ground(b.p.x, b.p.z), world.water);
        const inTree = world.trees.some((t, k) => k && t.burnt < 0.9 && t.clumps.some(([x, y, z, r]) => Math.hypot(x - b.p.x, y - b.p.y, z - b.p.z) < r * 0.75));
        if (b.p.y <= floor + 0.1 || inTree || b.life > 4 || ruin?.touches(b.p, 0.25 + 0.2 * b.big)) { if (b.p.y < floor) b.p.y = floor; burst(b.p, b.big); bolts.splice(i, 1); carried = null; }
      }
      let blowing = null;
      for (let i = gusts.length - 1; i >= 0; i--) {
        const g = gusts[i];
        g.t += dt; g.x += g.dx * g.speed * dt; g.z += g.dz * g.speed * dt;
        const u = Math.min(1, g.t / g.life), fade = Math.min(1, g.t / 0.12) * (1 - Math.max(0, (u - 0.55) / 0.45) ** 2), y = world.ground(g.x, g.z);
        // lines of moving air, and what it tears loose: blades of grass, petals
        const n = 150 * dt * (0.3 + 0.7 * fade) * (g.wide / 4.5);
        for (let q = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide), back = 9 * Math.random(), up = Math.random(); fx.spawn({ kind: 5, x: g.x - g.dz * s - g.dx * back, y: y + 0.25 + 3.2 * up * up, z: g.z + g.dx * s - g.dz * back, vx: g.dx * g.speed * 1.15, vy: rnd(1.2), vz: g.dz * g.speed * 1.15, life: 0.35 + 0.3 * Math.random(), size: [0.03, 0.03], colour: [0.94, 1, 0.97], alpha: 0.5, rot: 55 + 70 * Math.random() }); }
        // (and the dust and pollen it lifts off the meadow)
        const n3 = 34 * dt * fade;
        for (let q = Math.floor(n3) + (Math.random() < n3 % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide); fx.spawn({ kind: 2, x: g.x - g.dz * s, y: y + 0.3 + 0.5 * Math.random(), z: g.z + g.dx * s, vx: g.dx * 11 + rnd(1.5), vy: 0.6 + Math.random(), vz: g.dz * 11 + rnd(1.5), life: 0.9 + 0.7 * Math.random(), size: [0.35, 1.7], colour: [0.97, 0.98, 0.9], alpha: 0.13, drag: 1.4 }); }
        const n2 = 90 * dt * world.grassAt(g.x, g.z);
        for (let q = Math.floor(n2) + (Math.random() < n2 % 1 ? 1 : 0); q > 0; q--) { const s = rnd(g.wide * 0.8), petal = Math.random() < 0.25; fx.spawn({ kind: 4, x: g.x - g.dz * s, y: y + 0.25, z: g.z + g.dx * s, vx: g.dx * (9 + 9 * Math.random()) + rnd(2), vy: 2 + 4 * Math.random(), vz: g.dz * (9 + 9 * Math.random()) + rnd(2), life: 1.2 + Math.random(), size: [petal ? 0.045 : 0.07, petal ? 0.045 : 0.07], colour: petal ? [[0.9, 0.2, 0.12], [0.2, 0.35, 0.9], [1, 0.95, 0.85], [0.95, 0.75, 0.1]][Math.floor(Math.random() * 4)] : [0.3, 0.62, 0.12], grav: -5, drag: 0.9, rot: Math.random() * 6.283, spin: rnd(9) }); }
        // it strips leaves off the trees it passes, and drives fire on ahead of it
        for (let t = 1; t < world.trees.length; t++) {
          const tree = world.trees[t];
          if (g.hit.has(t) || !tree.clumps.length || tree.burnt > 0.6 || Math.hypot(tree.x - g.x, tree.z - g.z) > g.wide + tree.r) continue;
          g.hit.add(t); tree.shake = 1; world.treeChanged(tree); heard?.('treeShake', { x: tree.x, z: tree.z });
          for (let q = 0; q < 130; q++) { const [x, cy, z, r] = tree.clumps[Math.floor(Math.random() * tree.clumps.length)]; fx.spawn({ kind: 4, x: x + rnd(r), y: cy + rnd(r * 0.6), z: z + rnd(r), vx: g.dx * (8 + 10 * Math.random()) + rnd(3), vy: 1 + 3 * Math.random(), vz: g.dz * (8 + 10 * Math.random()) + rnd(3), life: 1.6 + 1.4 * Math.random(), size: [0.13, 0.13], colour: tree.frost > 0.5 ? [0.85, 0.94, 1] : [0.3 + 0.3 * Math.random(), 0.62, 0.12], grav: -3.5, drag: 0.7, rot: Math.random() * 6.283, spin: rnd(9) }); }
        }
        fire.fan(g.x, g.z, g.dx, g.dz, g.wide);
        ruin?.push(g.x, g.z, g.dx, g.dz, g.wide, 20 * fade, dt);
        ruin?.gust(g.x, g.z, g.dx, g.dz, g.wide, (g.wide - 4.5) / 4.5);
        blowing = { g, fade };
        if (g.t >= g.life) gusts.splice(i, 1);
      }
      if (blowing) { U.uGust.value.set(blowing.g.x, blowing.g.z, blowing.g.wide * 1.4, 1.9 * blowing.fade); U.uGustDir.value.set(blowing.g.dx, blowing.g.dz); U.uGustTail.value = Math.min(blowing.g.t * blowing.g.speed, 16); } else U.uGust.value.w = 0;
      // (a tree a gust has struck goes on shaking for a moment)
      for (let t = 1; t < world.trees.length; t++) { const tree = world.trees[t]; if (tree.shake > 0) { tree.shake = Math.max(0, tree.shake - dt * 0.8); world.treeChanged(tree); } }

      // --- light, the seal, the shock in the grass, and the staff ---
      lit = false;
      flash.power = Math.max(0, flash.power - dt * 2.6); shock.power = Math.max(0, shock.power - dt * 2.2);
      U.uPush.value[1].set(shock.x, shock.z, shock.r * (1.3 - 0.5 * shock.power), 2.2 * shock.power);
      if (carried) lamp(0, carried.p.x, carried.p.y, carried.p.z, 5 + 5 * carried.big, [1.2, 0.5, 0.13], Math.min(1, carried.life * 2.5));
      else if (target && down) lamp(0, target.x, target.y + 1, target.z, 9, spell.key === 'growth' ? [0.8, 1, 0.42] : [col.r, col.g, col.b], spell.key === 'growth' ? 0.6 : spell.pour ? 0.9 : 0.5 * charge);
      else lamp(0, 0, -999, 0, 1, [0, 0, 0], 0);
      blast.update(dt, realDt, camera.position);
      cleave?.update(realDt);
      giant?.update(realDt);
      hole.update(dt, realDt, camera.position);
      twister.update(dt, realDt, camera.position);
      purple?.update(dt, realDt, camera.position);
      blueMoon?.update(dt, realDt, camera);
      zenith?.update(dt, realDt, camera);
      doom?.update(dt, realDt, camera);
      gojo?.update(dt, realDt, camera.position);
      earth?.update(dt, realDt);
      barrier?.update(realDt, realDt); if (walker) barrier?.sphereAt(V(walker.feet.x, walker.feet.y + 1.1, walker.feet.z));
      zoltraak?.update(realDt);
      grid?.update(dt); slashes?.update(dt);
      domain?.update(dt, realDt, camera.position, Boolean(time && time.phase !== 'idle'), walker.feet);
      const hl0 = hole.light.power >= twister.light.power ? hole.light : twister.light, hl1 = purple && purple.light.power > hl0.power ? purple.light : hl0, hl2 = domain && domain.light.power > hl1.power ? domain.light : hl1, hl3 = gojo && gojo.light.power > hl2.power ? gojo.light : hl2, hl = gojo && gojo.hollow.light.power > hl3.power ? gojo.hollow.light : hl3, bl0 = blast.light.power >= hl.power ? blast.light : hl, bl1 = zenith && zenith.light.power > bl0.power ? zenith.light : bl0, bl = doom && doom.light.power > bl1.power ? doom.light : bl1;
      if (bl.power > flash.power * flash.power) lamp(1, bl.x, bl.y, bl.z, bl.r, bl.c, bl.power); else lamp(1, flash.x, flash.y, flash.z, flash.r, flash.c, flash.power * flash.power);
      const [ground, tree] = fire.lamps();
      lamp(2, ground.x, ground.y, ground.z, 15, [2.2, 0.85, 0.2], ground.power);
      lamp(3, tree.x, tree.y, tree.z, 20, [2.2, 0.85, 0.22], tree.power);
      U.uLampOn.value = lit ? 1 : 0;
      // (a blast leaves its circle branded on the burnt ground for a while)
      let branded = false;
      if (seal <= 0 && blast.brand > 0) { branded = true; target = blast.centre; seal = blast.brand; U.uSeal.value.z = 12; }
      U.uSealSides.value = branded ? 8 : spell.sides;
      if (domain?.kind === 'cosmos') { seal = 0; sealPower = 0; }
      else sealPower += ((seal > 0 ? seal : 0) - sealPower) * Math.min(1, dt * (seal > 0 ? 8 : 5));
      if (target) { U.uSeal.value.x = target.x; U.uSeal.value.y = target.z; }
      U.uSeal.value.w = sealPower; if (branded) U.uSealCol.value.set(3.4, 0.75, 0.1); else if (spell.key === 'tornado' && twister.fire > 0.3) U.uSealCol.value.set(5, 1.4, 0.3); else if (spell.key === 'growth') U.uSealCol.value.set(0.85, 1.35, 0.4); else if (spell.key === 'explosion') U.uSealCol.value.set(7, 1.6, 0.3); else U.uSealCol.value.set(col.r * 2.4, col.g * 2.4, col.b * 2.4);
      staff.cast(col, power, circle, kick, dt, spell.sides);
      // the stream from the staff, for a spell that is poured
      // (a whirlwind is on a lead only once it stands: until then nothing goes from the staff, it all happens over there)
      const pouring = (spell.pour && down) || tether || (leash && twister.down);
      beamPower += ((pouring ? 1 : 0) - beamPower) * Math.min(1, dt * (pouring ? 10 : 7));
      if (pouring) { beamKind = spell.key; if (tether) beamTo.copy(hole.centre); else if (leash) beamTo.copy(twister.base).setY(twister.base.y + 5); else if (target) beamTo.copy(target); else beamTo.copy(tip).addScaledVector(dir, Math.min(hit.dist, reach)); }
      const span = tip.distanceTo(beamTo);
      if (beamKind === 'tornado') beam.set(tip, beamTo, 0, 0.012, 0.35, [0.25, 0.7, 0.75], [0.9, 1, 1], beamPower * 0.4);
      else if (beamKind === 'singularity') beam.set(tip, beamTo, 0, 0.012, 0.28, [0.3, 0.12, 1], [1, 0.8, 1], beamPower * 1.1);
      else if (beamKind === 'frost') beam.set(tip, beamTo, 0, 0.02, 0.5, [0.16, 0.5, 1], [0.75, 0.95, 1], beamPower * 1.3);
      else beam.set(tip, beamTo, (7 * (span / 15) ** 2) / 8, 0.02, 0.36, [0.25, 0.85, 0.15], [1, 0.9, 0.4], beamPower * 1.1);
      // (a spell let go from the staff: a circle of runes before it, in its colour)
      if (sigils && kick - kickWas > 0.45 && spell.key !== 'sky') sigils.add(tmp.copy(tip).addScaledVector(dir, 0.6), dir, 0.42 + 0.2 * Math.min(2, kick), [col.r * 2.6, col.g * 2.6, col.b * 2.6], { life: 0.45, spin: 4 });
      kick = Math.max(0, kick - dt * 5);
      kickWas = kick;
      down = rawDown; altNow = rawAlt;
    },
  };
  select(0);
  return api;
}
