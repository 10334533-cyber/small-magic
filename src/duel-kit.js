// What a duel took from the meadow: the Cleave, the Constellation, Zeus's Spear and the Chains (cleave.js,
// constellation.js, smite.js, chains.js), each as it is seen there, and fought by the duel's own rules (duel.js).
//
// Each wizard has a copy of all four. This page's own are cast by its keys (or, for the game's rival, by his mind);
// the other player's are driven by what their page says (`told`), so that what they cast is seen here as it is there.
// As with everything in a duel, whoever a spell reaches is the one who says what it did: so the Spear's sky, the
// Chains, a cut and a shot are judged on the page of whoever stands under, in, or before them (`blow`).
//
//   the Cleave         held (1): the view is held and the look draws a line across it; let go, the sheet through the
//                      eye and the line is cut, and whoever stands in it is struck
//   the Constellation  held (2): the look writes circles in the air; let go, each looses a shot that turns after
//                      whoever was looked at
//   Zeus's Spear       the left button held past a tap: it grows; let go, it is thrown where it is aimed and plants itself, and a moment later
//                      the sky comes down it: whoever is near the spear then is struck, by how long it was held
//   the Chains         pressed (E) while the look is on him, near enough: seals open round him and a chain out of each
//                      takes a limb; he is hauled a little off the ground and hangs, held, for a moment (no moving,
//                      casting, warding or dashing), takes a little as they bite, and they give one by one
//   Vermilion          Q, pressed or held: small red lights loosed one after another, eleven, then a wait; each
//                      turns after whoever it was loosed at, if the look was near them, and bursts where it strikes
// A ward up at the moment stops any of them.
import * as THREE from 'three';
import { createCleave } from './cleave.js';
import { createConstellation } from './constellation.js';
import { createChains } from './chains.js';
import { createSmite } from './smite.js';
import { createVermilion } from './vermilion.js';
import { createMore, MORE } from './duel-more.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const R = Math.random, rnd = (a = 1) => (R() - 0.5) * 2 * a, between = (a, b) => a + (b - a) * R();
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => [r2(v.x), r2(v.y), r2(v.z)];
/** The four, as a wizard's `casting` names them, in the order their sockets are shown (duel-hud.js). */
export const KIT = ['cleave', 'con', 'spear', 'chains', 'ver'];
// (a loadout (duel-loadout.js) may hold others in their places: the Gaze, the Great Shield and Earth, duel-more.js.
// Which of them a wizard may cast is `d.has(w, k)`; with the made loadout it is these, as it always was)
/** The rules of the four (duel.js RULES): each a wait after it, and what it takes. */
export const KIT_RULES = {
  // the Cleave: drawn for `least` at the least (and in the air, he hangs while it is drawn, for `hang` at the most); its instant `pace` times as fast as the meadow's; what it takes; how
  // thick its sheet is to a body (m either side); how far it reaches; how hard it throws
  cleave: { least: 0.5, pace: 2.5, damage: 24, thick: 0.3, reach: 32, throw: 6, every: 4, hang: 1.5,
    // (how much of a body it takes in past its own thickness, either side and at its ends: his girth, and some more)
    fat: 0.6 },
  // the Constellation: what each shot takes, and the most a volley can take (a long one is no longer a kill); how
  // near a shot must pass; how long the rival writes his
  con: { shot: 1.5, most: 18, near: 0.95, draws: [0.8, 1.4], every: 7, lock: 16 * Math.PI / 180 },
  // Zeus's Spear: thrown into someone (planted within `stick` m of them) it takes `into` as it goes in; the sky then
  // takes `strike` at its foot and less to `edge` over `wide`, by how long it was held; of whoever threw it, `self`;
  // thrown no further than `reach`
  // (planted within `stick` of him, it is in him: the sky's answer follows him wherever he goes, and finds him)
  spear: { stick: 2, into: [8, 14], strike: [20, 34], wide: [2.6, 5], edge: 0.4, self: 0.5, reach: 40, every: 8, leap: 9 },
  // the Chains: he is taken if he is within `reach` m of whoever casts them and within `aim` of the middle of the look (a cosine; his own
  // page allows `slack` more, for what moved while it was on its way). They bite `bites` s after and take `bite`; he is
  // hauled up `lifts` m in `hauls` s and hangs, held, `holds` s in all, the last `gives` of them giving one by one.
  // Cast at no one: a wait of `miss` only.
  chains: { reach: 26, aim: 0.965, slack: 0.03, bites: 0.4, bite: 6, lifts: 1.1, hauls: 0.35, holds: 2.8, gives: 0.45, every: 12, miss: 1.5,
    // (held, each press of the left button is a heave against them: `heave` s off the hold, until no less than `least` is left.
    // Held long enough, unheaved, for Zeus's Spear to be thrown into him; heaved as hard as a hand can, out at `least`,
    // which a Spear thrown at once can still just reach)
    heave: 0.14, least: 1.2 },
  // Vermilion: what each light takes, and the eleventh; how near one must pass to strike; how wide of them the look may be
  ver: { shot: 1, last: 4, near: 0.85, lock: 11 * Math.PI / 180 },
};

/**
 * `d`: the duel's own, that the four are fought by: { you, foe, both, game, rules, hurt(w, by, quiet, from, kind),
 * count(w, kind, what), THROWN, tell, hud, sparks(p, colour, n, speed), walls, net() (the other player, or null),
 * near(p1, q1, p2, q2), c1 (where near() found them nearest), has(w, k) (whether his loadout holds it) }.
 */
export function createDuelKit({ air, world, fx, fire, scene, camera, sound, d }) {
  const { you, foe, both, game } = d, K = KIT_RULES, Rl = d.rules;
  const heard = (what, o) => sound?.cue(what, o);
  const tmp = V(), tmp2 = V(), look = V(), low = V(), high = V(), grip = V(), UP = V(0, 1, 0), lookM = new THREE.Matrix4();

  // (the arena's stones, which stand still in a duel (ruin.js `still`): what stops a spell on its way. Given to the
  // Constellation and Vermilion as the world's ruin, of which they ask only where a line meets it; the Cleave, the
  // Spear's sky and the Chains ask `covered`)
  const cover = { ray: (o, dd, max) => world.stoneRay?.(o, dd, max) ?? null, blast() {}, heave() {}, erase() {}, touches: () => false };
  const cv = V();
  /** Whether a stone or a standing wall is between a and b. */
  function covered(a, b) {
    const l = cv.subVectors(b, a).length();
    if (l < 0.05) return false;
    return world.stoneRay?.(a, cv.divideScalar(l), l - 0.3) != null || Boolean(d.walls.cross(a, b));
  }
  function kitOf(w) {
    const k = {
      cleave: createCleave({ air, world, ruin: null, fx, scene, camera, heard }),
      con: createConstellation({ scene, camera, world, ruin: cover, fx, heard, tint: w === foe ? [1, 0.55, 0.9] : [1, 1, 1], brushDot: w === you }),
      smite: createSmite({ air, world, fx, fire, ruin: null, scene, heard: (what, o) => { heard(what, o); spearSaid(o, w); } }),
      // (the Chains this wizard casts: drawn round whoever they take)
      chains: createChains({ scene, fx }),
      ver: createVermilion({ air, world, fx, ruin: cover, scene, heard }),
      // (where his eye is, and which way it looks: the Constellation is written before it)
      frame: { eye: V(), quat: new THREE.Quaternion() },
      plan: null,
    };
    k.cleave.fight = { least: K.cleave.least, pace: K.cleave.pace };
    k.cleave.onCut = (c) => cutBy(c, w);
    k.con.target = () => targetOf(w);
    k.con.passed = (a, b, great, s) => shot(w, a, b, s);
    k.con.block = (a, b) => wardIn(w.against, a, b);

    k.ver.spare = true;
    // (their bursts kept small, and no dust: with little help to aim, what is aimed at must be seen)
    k.ver.soft = true; k.con.soft = true;

    k.ver.target = () => verTarget(w);

    k.ver.hits = (a, b) => { const v = w.against; if (v.dead) return null; return wardIn(v, a, b) ?? (nearBody(a, b, v) < K.ver.near ? V().copy(v.chest) : null); };

    k.ver.impact = (p, on, s) => { if (on) blow(w.against, s?.last ? K.ver.last : K.ver.shot, w, 'vermilion'); };

    return k;
  }

  // ---- what each does to whoever it reaches ----
  /** A blow from one of the four, on whoever of this page's own it reached: stopped by a ward up, else taken. */
  function blow(v, by, from, kind) {
    if (v.dead || (v.remote && !v.dc) || game.phase !== 'fight' || by <= 0) return;
    if (v.ward >= 0) {
      d.sparks(v.chest, [0.7, 0.9, 1], 18, 4); d.tell('blocked');
      if (from === you && v === foe) d.hud.word('Warded', v.chest);
      if (v === you && from === foe) d.net()?.send({ k: 'w' });
      return;
    }
    // (his Great Shield up before it: its caps take what they can, and what is left reaches him)
    if (from !== v && more.faces(v, from)) { by = more.guard(v, by, from); if (by <= 0.001) { d.tell('blocked'); return; } }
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
      for (const v of both) {
        if (v === w) continue;
        // (into him: where it came down at his feet, or on its way down through him, as through one held up in the Chains)
        const atFeet = Math.hypot(v.feet.x - p.x, v.feet.z - p.z) < S.stick && Math.abs(v.feet.y - p.y) < 2.5;
        const through = !atFeet && o.from && nearBody(o.from, p, v) < 0.9;
        if (!atFeet && !through) continue;
        blow(v, lerp(S.into[0], S.into[1], k), w, 'spear');
        // (it is in him now: where it stands goes where he goes)
        const at = through ? V().copy(d.c1).sub(v.feet) : V().subVectors(p, v.feet);
        o.stick?.({ part: 'body', at: (out) => out.copy(v.feet).add(at), keep() {}, way: (out) => out, ray: () => null });
        game.heard.push(`${w.who} spear in ${v.who}`);
      }
      return;
    }
    const wide = lerp(S.wide[0], S.wide[1], k), most = lerp(S.strike[0], S.strike[1], k);
    for (const v of both) {
      const dd = Math.hypot(v.feet.x - p.x, v.feet.z - p.z);
      if (dd > wide) continue;
      // (behind a stone from where it struck, he is sheltered)
      if (covered(tmp2.set(p.x, p.y + 1.2, p.z), v.chest)) continue;
      blow(v, most * lerp(1, S.edge, dd / wide) * (v === w ? S.self : 1), w, 'spear');
    }
    // (a wall standing at its foot is knocked down)
    for (const wl of d.walls.list) if (wl.on && wl.state === 'up' && Math.hypot(wl.x - p.x, wl.z - p.z) < wide) d.batter(wl, V(wl.x, wl.base + 1, wl.z), 999, 1);
    const far = tmp.copy(p).distanceTo(camera.position);
    game.shake = Math.max(game.shake, 1.0 * (1 - THREE.MathUtils.smoothstep(far, 6, 40)));
  }
  // (the Chains: cast along a look, at whoever it is on; seals open round him, a chain out of each takes a limb, he is
  // hauled a little up and hangs held, and they give one by one. Whoever they are cast at says whether they took him)
  const ORDER = [5, 3, 2, 4, 1, 0];
  // (what each chain takes: a wrist, a wrist, an ankle, an ankle, his neck, his hips: the bone, the bone it runs
  // toward, how far along, how thick)
  const HOLDS = [['LeftHand', 'LeftForeArm', 0.7, 0.07], ['RightHand', 'RightForeArm', 0.7, 0.07], ['LeftFoot', 'LeftLeg', 0.6, 0.075], ['RightFoot', 'RightLeg', 0.6, 0.075], ['Neck', 'Spine2', 0.9, 0.13], ['Hips', 'Spine1', 0.5, 0.15]];
  // (where each is on a body that is not drawn, as your own is in the first person: across him, up, ahead)
  const BARE = [[0.75, 1.45, 0.1], [-0.75, 1.45, 0.1], [0.15, 0.12, 0], [-0.15, 0.12, 0], [0, 1.5, 0], [0, 0.95, 0]];
  const SCALE = 0.62;
  let chainShake = 0;
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e1 = new THREE.Euler(), pv = V(), pv2 = V(), pv3 = V();
  /** Whether chains cast from `eye` along `dir` take him: near enough, on the look, and free to be taken. */
  /** Why chains cast from `eye` along `dir` would not take him: 'no' (not to be taken now), 'far', 'blocked' (a stone
   *  or a wall between), 'aim' (the look not on him); or null: they would. */
  function whyNot(v, eye, dir, slack = 0) {
    if (v.dead || v.bound || game.phase !== 'fight') return 'no';
    if (v.chest.distanceTo(v.against.chest) > K.chains.reach + (slack ? 2 : 0)) return 'far';
    // (not through a stone: the chains are thrown from the one who casts them)
    if (covered(v.against.chest, v.chest)) return 'blocked';
    tmp.subVectors(v.chest, eye); const far = tmp.length() || 1;
    return tmp.dot(dir) / far >= K.chains.aim - slack ? null : 'aim';
  }
  const takes = (v, eye, dir, slack = 0) => whyNot(v, eye, dir, slack) === null;
  /** Cast at no one: a few sparks where they went, a short wait, and (your own) why. */
  function fizzle(w, eye, dir) {
    d.sparks(tmp.copy(eye).addScaledVector(dir, 7), [1, 0.82, 0.4], 16, 2.5);
    const why = whyNot(w.against, eye, dir);
    if (w === you) d.hud.word(why === 'far' ? 'Too far' : why === 'blocked' ? 'Blocked' : 'Missed', tmp);
  }
  const lookAt = V();
  /** Whether your Chains, cast now, would take him: ready, your hands free, the look on him, near enough, nothing between. */
  function chainsWould() {
    if (you.wait.chains > 0 || you.casting || !free(you) || you.dash > 0 || you.dead) return false;
    return takes(foe, camera.position, camera.getWorldDirection(lookAt));
  }
  function castChains(w, eye, dir) {
    const v = w.against, net = d.net();
    d.count(w, 'chains', d.THROWN); w.kick = 1.4; game.heard.push(`${w.who} chains`);
    heard('chain', { p: w.tip, kind: 'throw' });
    if (w === you && net) {
      // (as it looks here: their page says whether they took them, `cy` or `cn`)
      send({ k: 'cb', e: r3(eye), d: r3(dir) });
      const on = takes(v, eye, dir);
      w.wait.chains = on ? K.chains.every : K.chains.miss;
      if (on) bind(v, w); else fizzle(w, eye, dir);
      return;
    }
    // (the game's rival at you, or you at him: judged here)
    if (takes(v, eye, dir) && (v.ward >= 0 || more.faces(v, w))) { blow(v, K.chains.bite, w, 'chains'); w.wait.chains = K.chains.every; return; }
    if (takes(v, eye, dir)) { bind(v, w); w.wait.chains = K.chains.every; if (w === you) caught(); } else { fizzle(w, eye, dir); w.wait.chains = K.chains.miss; }
  }
  /** Theirs, cast at you from `eye` along `dir`: whether they take you is said here, and told them. */
  function chainsAt(eye, dir) {
    d.count(foe, 'chains', d.THROWN); foe.kick = 1.4; heard('chain', { p: foe.tip, kind: 'throw' });
    if (!takes(you, eye, dir, K.chains.slack)) { send({ k: 'cn' }); return; }
    if (you.ward >= 0 || more.faces(you, foe)) { blow(you, K.chains.bite, foe, 'chains'); send({ k: 'cn' }); return; }
    bind(you, foe); you.bound.sure = true; foe.wait.chains = K.chains.every; send({ k: 'cy' });
  }
  /** Yours caught him: told you where your eye is and in your head, as a blow of yours is, though it took nothing. */
  function caught() { d.hud.caught?.('chains', 'Bound'); d.tell('caught'); }
  /** He is taken: whatever he had in hand is lost, the seals open round him, and the chains are thrown. */
  function bind(v, by) {
    drop(v); v.ward = -1;
    const P = K.chains, k = SCALE, yaw = Math.atan2(by.feet.x - v.feet.x, by.feet.z - v.feet.z), lx = Math.cos(yaw), lz = -Math.sin(yaw), fx_ = Math.sin(yaw), fz = Math.cos(yaw);
    const g = world.ground(v.feet.x, v.feet.z), cy = Math.max(g, v.feet.y) + P.lifts + 1.0;
    const b = v.bound = { by, t: 0, gone: 0, bit: false, sure: false, yaw, jerk: P.bites + P.hauls, ports: Array.from({ length: 6 }, () => V()), faces: Array.from({ length: 6 }, () => V()), big: [1, 1, 1, 1, 1, 1] };
    const put = (i, l, y, fw, big) => { b.ports[i].set(v.feet.x + lx * l * k + fx_ * fw * k, y, v.feet.z + lz * l * k + fz * fw * k); b.big[i] = big * k; b.faces[i].set(v.feet.x - b.ports[i].x, cy - y, v.feet.z - b.ports[i].z).normalize(); };
    put(0, 5.2, cy + 3.1 * k, 0.9, 1.25); put(1, -5.2, cy + 3.1 * k, 0.9, 1.25); put(2, 4.1, g + 1.1 * k, -0.7, 1.15); put(3, -4.1, g + 1.1 * k, -0.7, 1.15); put(4, 0.7, cy + 5.4 * k, -2.6, 1.35);
    b.ports[5].set(v.feet.x, g + 0.45, v.feet.z); b.faces[5].set(0, 1, 0); b.big[5] = 2.6 * k;
    const c = by.kit.chains;
    c.clear(); anchorsOf(v); c.cast(b.ports, b.faces, b.big);
    c.bite = (i) => { if (i % 2 === 0) heard('chain', { p: v.chest, kind: 'bite', n: i / 2 }); chainShake = Math.max(chainShake, v === you ? 0.35 : 0.15); };
    d.hud.word('Bound', pv3.set(v.feet.x, v.feet.y + 2.6, v.feet.z)); chainShake = Math.max(chainShake, v === you ? 0.5 : 0.25);
    game.heard.push(`${v.who} bound`);
  }
  /** He is let go: all at once (`all`), when it is cut short, or as the last of them gives. */
  function unbind(v, all) {
    const b = v.bound; if (!b) return;
    if (all) for (let i = 0; i < 6; i++) b.by.kit.chains.snap(i);
    v.bound = null; heard('chain', { p: v.chest, kind: 'free' });
  }
  /** Each frame he is held: they bite, they are hauled on, and over the end of it they give one by one. */
  function heldRuns(v, dt) {
    const b = v.bound; if (!b) return;
    const P = K.chains, c = b.by.kit.chains; b.t += dt;
    // (a heave: pressed by whoever is held, on their own page, and told the other)
    const heaving = v === you ? Boolean(v.wants.struggle) : !v.remote && !d.asleep?.() && R() < d.skill() * dt * 7;
    if (heaving && !b.heaving && b.t < P.holds) {
      b.cut = (b.cut ?? 0) + P.heave;
      if (b.cut <= P.holds - P.least) { b.t += P.heave; b.jolt = 1; c.jerk(0.6); chainShake = Math.max(chainShake, v === you ? 0.12 : 0.05); heard('chain', { p: v.chest, kind: 'haul' }); if (v === you && d.net()) send({ k: 'ct', t: Math.round(b.t * 100) / 100 }); }
    }
    b.heaving = heaving; b.jolt = Math.max(0, (b.jolt ?? 0) - dt * 7);
    if (!b.bit && b.t >= P.bites) { b.bit = true; blow(v, P.bite, b.by, 'chains'); }
    b.jerk -= dt; if (b.jerk <= 0) { b.jerk = 0.45; c.jerk(1); heard('chain', { p: v.chest, kind: 'haul' }); }
    const first = P.holds - P.gives, each = P.gives / 5;
    // (they redden as he gives, and as he heaves against them)
    const worn = clamp((b.cut ?? 0) / (P.holds - P.least), 0, 1);
    for (let j = b.gone; j < 6; j++) c.strain(ORDER[j], Math.max(0.75 * worn + 0.25 * (b.jolt ?? 0), clamp((b.t - (first + j * each - 0.3)) / 0.3, 0, 1)));
    while (b.gone < 6 && b.t >= first + b.gone * each) { c.snap(ORDER[b.gone++]); heard('chain', { p: v.chest, kind: b.gone === 6 ? 'free' : 'snap' }); }
    if (b.gone >= 6) { v.bound = null; return; }
    if (v.dead || game.phase !== 'fight') unbind(v, true);
  }
  /** Where each chain holds him: on his bones where his body is drawn, else across where it would be. */
  function anchorsOf(v) {
    const at = (v.chainAt ??= Array.from({ length: 6 }, () => ({ a: V(), b: V(), r: 0.1 })));
    const bones = v.figure?.body.visible ? v.figure.bones : null, yaw = v.bound?.yaw ?? v.yaw, rx = Math.cos(yaw), rz = -Math.sin(yaw), fx_ = Math.sin(yaw), fz = Math.cos(yaw);
    HOLDS.forEach(([n1, n2, part, r], i) => {
      const A = at[i], o1 = bones?.[n1], o2 = bones?.[n2];
      if (o1 && o2) { o1.getWorldPosition(A.a); o2.getWorldPosition(A.b); A.b.lerpVectors(A.a, A.b, part); A.r = r; return; }
      const [s, up, ah] = BARE[i];
      A.a.set(v.feet.x + rx * s + fx_ * ah, v.feet.y + up, v.feet.z + rz * s + fz * ah); A.b.copy(A.a); A.b.y += i === 5 ? 0.3 : -0.25; A.r = r;
    });
    return at;
  }
  /** His body in them, as it is drawn: his arms drawn out toward their seals, his legs half, his back arched. */
  function pose(v) {
    const b = v.bound, B = v.figure?.bones, c = b?.by.kit.chains; if (!b || !B) return;
    const t = b.t, wr = 0.5 + 0.5 * Math.sin(t * 9), on = (i) => (c.has(i) ? 1 : 0);
    const limb = (n, child, to, w, bend) => { const o = B[n], ch = B[child]; if (!o || !ch || w < 0.002) return;
      o.parent.getWorldQuaternion(q1).invert(); o.getWorldPosition(pv); pv.subVectors(to, pv).normalize().applyQuaternion(q1);
      o.quaternion.slerp(q2.setFromUnitVectors(pv2.copy(ch.position).normalize(), pv), w); ch.quaternion.slerp(q2.setFromEuler(e1.set(bend, 0, 0)), w); };
    limb('LeftArm', 'LeftForeArm', b.ports[0], on(0), 0.25 * wr); limb('RightArm', 'RightForeArm', b.ports[1], on(1), 0.25 * (1 - wr));
    for (const [i, n, ch] of [[2, 'LeftUpLeg', 'LeftLeg'], [3, 'RightUpLeg', 'RightLeg']]) { const o = B[n]; if (!o) continue; o.getWorldPosition(pv3); pv3.y -= 2 * SCALE; pv3.lerp(b.ports[i], 0.5); limb(n, ch, pv3, on(i) * 0.85, 0.3 + 0.25 * Math.sin(t * 8 + i)); }
    // (a heave: wrenched against them, all at once)
    const jo = b.jolt ?? 0;
    if (jo > 0.01) { B.Spine?.rotateY(0.35 * jo * (b.cut * 37 % 2 < 1 ? 1 : -1)); B.Spine2?.rotateX(0.25 * jo); B.LeftArm?.rotateZ(-0.3 * jo); B.RightArm?.rotateZ(0.3 * jo); }
    const k = Math.min(1, c.held / 3); B.Spine1?.rotateX(-0.22 * k); B.Spine2?.rotateX(-0.2 * k); B.Spine?.rotateY(0.22 * k * Math.sin(t * 7.3)); B.Head?.rotateX(-0.4 * k + 0.1 * k * Math.sin(t * 15));
  }
  /** Held, how a struggle against them stands: { k: how much of what can be heaved off has been (0 to 1), left: how
   *  much of the hold is left (1 to 0), jolt: a heave just made (1, fading) }, or null: not held. */
  function struggleOf(v) {
    const b = v.bound, P = K.chains; if (!b) return null;
    return { k: clamp((b.cut ?? 0) / (P.holds - P.least), 0, 1), left: clamp(1 - b.t / P.holds, 0, 1), jolt: b.jolt ?? 0 };
  }
  /** How far up he has been hauled, held (m), or null: he is not held. */
  function liftOf(v) {
    const b = v.bound; if (!b) return null;
    const u = clamp((b.t - K.chains.bites) / K.chains.hauls, 0, 1);
    return K.chains.lifts * (1 - (1 - u) ** 3);
  }
  /** How much of his pace someone has: none while he is held. */
  // (and less under the other's Gaze: duel-more.js)
  const slowOf = (v) => (v.bound ? 0 : 1) * more.slowOf(v);
  /** Whatever he had in hand, lost (the Spear before it is thrown, the circles gone, the line put away). */
  function drop(w) {
    const k = w.kit;
    if (w.casting === 'spear' && k.smite.phase === 'charge') k.smite.clear();
    else if (w.casting === 'con') k.con.drop();
    else if (w.casting === 'cleave') { if (w === you) k.cleave.cancel(); k.plan = null; }
    else more.drop(w);
    if (w.casting) { w.wait[w.casting] = Math.max(w.wait[w.casting] ?? 0, 1.5); w.casting = null; }
  }
  // (the Cleave: whether a cut passes through someone, and what it does to him)
  const cp = V(), cd = V();
  function crosses(c, feet) {
    const span = c.e1.angleTo(c.e2);
    for (let k = 0; k <= 8; k++) {
      cp.set(feet.x, feet.y + lerp(Rl.body.low, Rl.body.high, k / 8), feet.z).sub(c.eye);
      const off = cp.dot(c.n);
      const far = cp.length();
      if (Math.abs(off) > K.cleave.thick + K.cleave.fat || far > Math.min(c.reach, K.cleave.reach) + K.cleave.fat) continue;
      cd.copy(cp).addScaledVector(c.n, -off).normalize();
      // (past either end of the arc by as much as his girth, seen from where it was thrown)
      if (cd.angleTo(c.e1) + cd.angleTo(c.e2) < span + 0.1 + 2 * Math.atan2(K.cleave.fat, Math.max(far, 1))) return true;
    }
    return false;
  }
  function cutBy(c, w) {
    const v = w.against;
    d.count(w, 'cleave', d.THROWN);
    game.heard.push(`${w.who} cleave`);
    if (w === you && d.net()) d.net().send({ k: 'cut', eye: r3(c.eye), a: r3(c.e1), b: r3(tmp.copy(c.e1).multiplyScalar(Math.cos(c.theta)).addScaledVector(c.e2, Math.sin(c.theta))) });
    if (v.dead || (v.remote && !v.dc) || !crosses(c, v.feet)) return;
    // (a wall or a stone between: it takes the cut)
    if (covered(c.eye, v.chest)) return;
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
    // (behind a stone, nothing goes after him: the shots go where they were aimed, and the stone takes them)
    if (v.dead || covered(w.chest, v.chest)) return null;
    if (w === you) { camera.getWorldDirection(look); return look.angleTo(tmp2.subVectors(v.chest, camera.position)) < K.con.lock ? v.chest : null; }
    return v.chest;
  }
  // (Vermilion: whom its lights go after. Theirs: the rival, if the look is near him. The rival's: them. The other

  // player's, shown here: them, if their page said the light was loosed near enough to go after them)

  function verTarget(w) {

    const v = w.against;

    if (v.dead || covered(w.chest, v.chest)) return null;

    if (w === you) { camera.getWorldDirection(look); return look.angleTo(tmp2.subVectors(v.chest, camera.position)) < K.ver.lock ? v.chest : null; }

    if (w.remote) return their.verLock ? v.chest : null;

    return v.chest;

  }

  function shot(w, a, b, s) {
    const v = w.against;
    if (s?.hit || v.dead || (v.remote && !v.dc) || nearBody(a, b, v) > K.con.near) return;
    // (whoever is out of the caster's sight behind a stone is not found by a shot that strays round it)
    if (covered(w.chest, v.chest)) return;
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
  /** Where the Spear is thrown: where it is aimed, no further than `reach`. */
  function placeOf(w, at) {
    const p = V().copy(at), dx = p.x - w.feet.x, dz = p.z - w.feet.z, dd = Math.hypot(dx, dz), S = K.spear;
    if (dd > S.reach) { p.x = w.feet.x + dx * S.reach / dd; p.z = w.feet.z + dz * S.reach / dd; p.y = world.ground(p.x, p.z); }
    return p;
  }
  /** Whether he has his hands free of the duel's own spells. */
  const free = (w) => w.hold < 0 && w.gather < 0 && w.frost < 0 && w.ward < 0 && !w.bound;
  const send = (m) => d.net()?.send(m);
  // (the Gaze, the Great Shield and Earth, for a loadout that holds them)
  const more = createMore({ air, world, fx, fire, scene, camera, d, h: { blow, covered, free, send, heard } });
  const has = (w, k) => d.has?.(w, k) ?? KIT.includes(k);

  /** What a wizard of this page's own does with the four, by what is asked of him (`wants.cleave` and the rest, held). */
  function decide(w, dt, fight) {
    const want = w.wants, k = w.kit, mine = w === you;
    // (put down by anything that ends it: the round over, or a dash)
    // Zeus's Spear
    const spearHeld = (want.spear || w.boltSpear) && has(w, 'spear');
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
    // the Chains: cast as their key goes down
    const press = want.chains && !w.chainsDown && has(w, 'chains'); w.chainsDown = want.chains;
    if (press && fight && !w.casting && w.wait.chains <= 0 && free(w) && w.dash <= 0) {
      const eye = V().copy(mine ? camera.position : w.chest), dir = V();
      if (mine) camera.getWorldDirection(dir);
      else { const e = (1 - d.skill()) * 0.05; dir.subVectors(w.against.chest, eye).normalize(); dir.x += rnd(e); dir.y += rnd(e * 0.5); dir.z += rnd(e); dir.normalize(); }
      castChains(w, eye, dir);
    }
    // Vermilion: a light loosed whenever it is asked for and one is ready, from the tip of the staff

    if (fight && want.ver && !w.casting && w.ward < 0 && w.gather < 0 && w.hold < 0 && !w.bound) {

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
    more.decide(w, dt, fight, (k) => has(w, k));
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
  const their = { cleave: null, verLock: false };
  function told(m) {
    const w = foe, k = w.kit;
    if (m.k === 'mb') { k.smite.begin(); w.casting = 'spear'; }
    else if (m.k === 'mr') { k.smite.release(V(...m.at), w.tip, null); w.casting = null; w.kick = 1.4; d.count(w, 'spear', d.THROWN); }
    else if (m.k === 'cb') chainsAt(V(...m.e), V(...m.d));
    else if (m.k === 'cy') { you.wait.chains = K.chains.every; if (!foe.bound) bind(foe, you); foe.bound.sure = true; caught(); }
    else if (m.k === 'ct') { if (foe.bound && m.t > foe.bound.t) foe.bound.t = m.t; }
    else if (m.k === 'cn') { if (foe.bound && !foe.bound.sure) unbind(foe, true); }
    else if (m.k === 'cut') { k.cleave.strike(V(...m.eye), V(...m.a), V(...m.b), { stops: false, after: false, pace: K.cleave.pace, hold: false, circle: false, shove: 5, reach: K.cleave.reach }); w.kick = 1.3; their.cleave = null; }
    else if (m.k === 'zb') { k.con.hold(true, 0, frameOf(w, you.chest), V(...m.m)); w.casting = 'con'; }
    else if (m.k === 'zw') k.con.writeAt(m.x, m.y);
    else if (m.k === 'zf') { k.con.hold(false, 0, frameOf(w, you.chest)); w.casting = null; w.kick = 1.2; d.count(w, 'constellation', d.THROWN); }
    else if (m.k === 'zd') { k.con.drop(); w.casting = null; }
    else if (m.k === 'vs') { their.verLock = m.lk === 1; k.ver.shoot(V(...m.p), V(...m.d), { last: m.l === 1, n: m.n }); w.kick = Math.max(w.kick, 0.6); d.count(w, 'vermilion', d.THROWN); }
    else if (more.told(m)) { /* (the Gaze, the Great Shield and Earth: duel-more.js) */ }
    else return false;
    return true;
  }
  you.kit.ver.onShot = (from, v, lock, last, n, told) => { if (!told) send({ k: 'vs', p: r3(from), d: r3(v), l: last ? 1 : 0, n, lk: lock ? 1 : 0 }); };
  you.kit.con.wrote = (c, x, y) => send({ k: 'zw', x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 });

  return {
    you: you.kit, foe: foe.kit, crosses, slowOf, cut, volley, told, pose, liftOf, struggleOf, chainsWould, more,
    /** A wizard's loadout holds these: what they need is made for him (duel-more.js), and what he has waits for nothing. */
    ensure(w, list) { for (const k of list) if (MORE.includes(k)) more.make(w, k); },
    /** The rival's use of what his loadout holds beyond the made kit. */
    think: (w, o, mind, dt, dd, handsFree) => more.think(w, o, mind, dt, dd, handsFree, (k) => has(w, k)),
    /** How he is posed for those (the Gaze, Earth): { reach, focus }, or null. */
    poseOf: (w) => more.pose(w),
    /** Whether the Gaze, held open, carries him up. */
    lifts: (w) => more.lifts(w),
    /** How far a Singularity of the other's pulls him this frame ([x, z] m), or null. */
    pullOf: (w, dt) => more.pullOf(w, dt),
    /** What reaches him of a blow from `from` that does not come through the kit (Classic's spells in the Arena): his
     *  Great Shield, up before it, takes what it can, as it does the kit's. */
    guarded: (v, by, from) => (from && from !== v && more.faces(v, from) ? more.guard(v, by, from) : by),
    /** What this page's own wizard says of the four with how he is (duel.js `say`): the line of his Cleave as it is drawn. */
    said() {
      const o = {};
      const c = you.kit.cleave;
      if (c.phase === 'draw') { const st = c.stroke; o.cl = [...r3(st.eye), ...r3(st.from), ...r3(st.to)]; }
      more.said(o);
      return o;
    },
    /** How the other player is, as they last said it: their Cleave being drawn shown. */
    heard(m, dt) {
      const k = foe.kit;
      if (foe.casting === 'spear') k.smite.hold(dt, null);
      more.heard(m, dt);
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
    /** Struck while casting one: it is lost (the Spear before it is thrown, the circles gone, the line put away). */
    broken: drop,
    /** The mouse or stick, while the Cleave's line or the Constellation is drawn, moves the brush and not the view (returns true). */
    steer(dx, dy) { return Boolean(you.kit.cleave.steer(dx, dy) || you.kit.con.steer(dx, dy)); },
    /** Whether this page's own wizard is held still: drawing a Cleave. */
    get still() { return you.kit.cleave.locked; },
    /** All of it put away, for a round begun. */
    clear() {
      for (const w of both) { const k = w.kit; k.cleave.clear(); k.con.clear(); k.smite.clear(); k.chains.clear(); k.ver.clear(); k.plan = null; w.boltSpear = false; w.casting = null; w.bound = null; w.chainsDown = false; for (const key of KIT) w.wait[key] = 0; }
      their.cleave = null;
      more.clear();
    },
    /** Each frame: who stands where, and the four run on. */
    update(dt) {
      for (const w of both) {
        const k = w.kit;
        // (the Spear is held where the staff is: in his hands, where his figure is seen, as in the sandbox)
        if (k.smite.busy) k.smite.who(w.feet, w.tip, w.figure?.body.visible ? w.figure.held.group.getWorldPosition(grip) : grip.set(w.tip.x, w.tip.y - 0.7, w.tip.z));
        k.smite.update(dt, dt); k.cleave.update(dt); k.con.update(dt, dt); k.ver.update(dt, dt, camera.position);
      }
      for (const v of both) heldRuns(v, dt);
      for (const w of both) if (w.kit.chains.busy) w.kit.chains.update(dt, anchorsOf(w.against), camera);
      more.update(dt);
      chainShake *= Math.exp(-dt * 6);
    },
    /** How hard the eye is shaken by them, and how much wider it is opened. */
    get shake() { return (you.kit.smite.shake + foe.kit.smite.shake * 0.5 + chainShake + you.kit.cleave.shake + foe.kit.cleave.shake * 0.5 + you.kit.con.shake + foe.kit.con.shake * 0.5 + you.kit.ver.shake + foe.kit.ver.shake * 0.5 + more.shake) * 0.5; },
    get fov() { return you.kit.smite.fov + you.kit.cleave.fov + you.kit.con.fov + more.fov; },
  };
}
