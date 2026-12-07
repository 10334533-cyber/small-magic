// The burden shared, and the protector called: what whoever has tamed Mahoraga can do for him, and he for them.
//
// Asked for: « j'aimerais implémenter ça pour counter les sorts des boss qui one shot mahoraga en allié, donc sépare
// le sort qui l'invoque et le sort du share burden, le joueur prend mid life les attaques des boss qui one shottent,
// et 100% des autres dégats, affiche bien la roue au dessus de mahoraga, click gauche c'est ce sort et clic droit fais
// dash mahoraga au jouer pour agir comme protecteur, les dégats sont pris par lui et pas par le joueur », and « affiche
// la roue au dessus du joueur pour share burden aussi » (2026-12-07).
//
// He learns a thing only by living through it; and there are things done to him, theirs, that leave nothing of him to
// have learned them (Sister Lize's arrow, lize.js `pyre`). So:
//
//   The burden shared (the button): whoever plays takes up his wheel, and wears its like over their own head for as
//   long. While they carry it, what another does to him is not his to take but theirs: so much of their life as it
//   would have taken of his (all of it: « 100% des autres dégats »), and never more than half of theirs at one blow,
//   which is what a thing that would have ended him outright costs them (« mid life »). He is shown it all the same,
//   and learns it (mahoraga.js `bearer`): the wheel turns, theirs with his, and once he has learned it through he
//   stands against it himself. A press takes it up and a press lays it down; it is laid down of itself when he is
//   gone, or they are felled under it, and then it waits before it can be taken up again (spells.js `COOL.burden`).
//   Whoever carries it has still to live through what they carry.
//
//   The protector (the other button, held): he is before them at once, out along their look, as the ward of
//   Defensive Magic stands before them, his arms across him, and keeps that place as their look turns; and for as long
//   as it is held, what would have struck them strikes him (mahoraga.js `ward`, `shield`;
//   entities.js `ward`): none of it theirs, all of it his, as a thing done to him, and learned as he learns any. Let
//   go, he is gone back at whoever he is against. He goes both ways as he goes in his second phase. Asked for: « mahoraga
//   doit se mettre devant le curseur, à la manière du sort de protection, possibilité de tourner la souris pour changer
//   l'angle, la durée 3 secondes max, puis il redash sur l'ennemi, dash de la deuxieme phase pour les deux phases de
//   la protection », and then, of its three seconds, « au lieu de 3 secondes, enleve la limite », « juste un cooldown de
//   10 secondes » (2026-12-07).
//
// Nothing of this is the eye's: no shake, no light over the view, no eye taken. What is seen is the two wheels, his
// lit and larger over him, theirs over them turning as his turns, and motes of its gold going from theirs to his each
// time something is borne.
import * as THREE from 'three';

/** Of their life, the most one thing borne takes (what would have ended him: « mid life »). `SHARE`: how much of the rest (« 100% »). */
const HALF = 0.5, SHARE = 1;
/**
 * Their wheel: how far over the crown of their head its middle is (m), and how great beside his own (his is 1.12 m to its
 * handles' ends, times his size). Close over them: « rend la roue plus proche de la tete du joueur » (2026-12-07; it
 * stood 0.72 over 1.8 m, most of a metre clear of them).
 */
const CROWN = 1.72, OVER = 0.2, SIZE = 0.4;
const TAU = Math.PI * 2;

/**
 * `tally(part)`: where the fight keeps its own count of whoever plays' life (the rival's: life.js), so much of it is
 * taken from that, and it answers true; `downed()`: whether that count has them down.
 */
export function createBurden({ mahoraga, player, walker, scene, air, fx, heard = null, tally = null, downed = null }) {
  const him = () => mahoraga?.ally ?? null;
  const say = (what, o = {}) => heard?.('mahoraga', { what, ...o });
  // (what was borne: how many things, how much of their life in all, the last of them, and the last few for the tools)
  let on = false, shown = 0, strain = 0, bob = 0, took = 0, lost = 0, last = null, why = '', turnsWas = 0, flash = 0;
  const log = [];
  let wheel = null;
  const at = new THREE.Vector3(), to = new THREE.Vector3();

  /** Asked by him of each thing another does to him while his wheel is carried (mahoraga.js `bearer`): theirs to take. */
  function bear(kind, part, h) {
    if (!on || player.felled || downed?.()) return false;
    const of = Math.min(HALF, Math.max(0, part) * SHARE), share = of * player.most, had = player.life;
    const lostNow = share <= 0 ? 0 : tally?.(of) ? share : player.bear(share);
    took++; lost += lostNow; strain = Math.max(strain, Math.min(1, 0.3 + part * 2));
    last = { kind, part: +part.toFixed(4), share: +share.toFixed(2), had: +had.toFixed(1), left: +player.life.toFixed(1), ended: Boolean(h?.ashen) || part >= 1 };
    log.push(last); if (log.length > 40) log.shift();
    // (what was borne goes from their wheel to his: motes of its gold, the more the more it was)
    const M = him()?.wheel;
    if (M && wheel && share > 0.05) motes(Math.round(6 + 22 * Math.min(1, part * 2)), M.at);
    return true;
  }
  function motes(n, goal) {
    at.copy(wheel.pivot.position); to.copy(goal);
    const far = at.distanceTo(to); if (far > 90 || far < 0.5) return;
    const T = Math.min(0.9, 0.3 + far / 60);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = 0.45 * SIZE * (0.4 + Math.random()), x = at.x + Math.cos(a) * r, z = at.z + Math.sin(a) * r, y = at.y + (Math.random() - 0.5) * 0.1, t = T * (0.7 + 0.9 * Math.random());
      // (motes of its gold, and now and then a rune of it; none of them a line)
      fx.spawn({ kind: i % 4 === 3 ? 7 : 3, x, y, z, vx: (to.x - x) / t + (Math.random() - 0.5) * 2, vy: (to.y - y) / t + 1.5 * Math.random(), vz: (to.z - z) / t + (Math.random() - 0.5) * 2, life: t, size: i % 4 === 3 ? [0.34, 0.2] : [0.26, 0.06], colour: [1.15, 0.86, 0.36], spin: (Math.random() - 0.5) * 6 });
    }
  }
  function end(reason = 'laid') {
    if (!on) return;
    on = false; why = reason;
    const M = him(); if (M) { if (M.bearer === bear) M.bearer = null; M.link = 0; }
    say('order', {});
  }
  // (their protector: what would strike, burn or take hold of them is asked of him first)
  player.ward = (h) => him()?.shield(h) ?? false;

  const api = {
    /** Whether his wheel is carried now; 'idle' or 'shared'. */
    get on() { return on; }, get phase() { return on ? 'shared' : 'idle'; },
    /** Whether it can be taken up: he is theirs, at their side and standing, and they are on their feet. */
    get can() { const M = him(); return Boolean(M && mahoraga.tamed && M.phase === 'ally' && M.entity.alive && !player.felled && !downed?.()); },
    /** His wheel taken up. Says whether it was. */
    begin() {
      if (on) return true;
      if (!api.can) return false;
      const M = him();
      on = true; why = ''; took = 0; lost = 0; last = null; turnsWas = M.adapt.turns;
      M.bearer = bear; M.link = 1;
      say('notch', { p: walker.feet });
      return true;
    },
    /** Laid down. */
    end() { end('laid'); },
    /** He is called as their protector. Says whether he comes. And let go from it: he goes back at whoever he is against. */
    ward() { return Boolean(him()?.ward()); },
    unward() { him()?.unward(); },
    /** How long he stands for them yet (s). */
    get warding() { return him()?.warding ?? 0; },
    /** The line under the spell's name, by how things stand (`wait`: how long before he can be called before them again, s). */
    tip(wait = 0) {
      const M = him();
      if (!mahoraga?.tamed) return 'Defeat Mahoraga first: this spell needs him at your side';
      if (!M || M.phase !== 'ally' || !M.entity.alive) return 'Call Mahoraga to your side first';
      return `${on ? 'Click: give the wheel back' : 'Click: carry his wheel, and take his damage for him'} · ${M.warding > 0 ? 'He is protecting you' : wait > 0.05 ? `He can protect you again in ${Math.ceil(wait)} s` : 'Hold the right button: he guards where you aim'}`;
    },
    /** Not drawn, though carried (main.js: seen through their own eyes, or the eye drawn in close on them, it was most of the view). */
    hidden: false,
    /** For the tools: all of it. */
    get state() { const M = him(); return { on, can: api.can, why, took, lost: +lost.toFixed(2), last, shown: +shown.toFixed(2), strain: +strain.toFixed(2), warding: +(M?.warding ?? 0).toFixed(2), wardTook: M?.wardTook ?? 0, wheel: wheel ? { seen: wheel.wheel.visible, at: wheel.pivot.position.toArray().map((x) => +x.toFixed(2)), size: +wheel.wheel.scale.x.toFixed(3), turn: +wheel.wheel.rotation.y.toFixed(3) } : null, log: log.slice(-12) }; },
    /** The world put back: nothing carried, nothing shown, at once and without a sound. */
    clear() {
      on = false; why = ''; shown = strain = flash = 0; took = 0; lost = 0; last = null; log.length = 0;
      const M = him(); if (M) { if (M.bearer === bear) M.bearer = null; M.link = 0; }
      if (wheel) wheel.wheel.visible = false;
    },
    update(dt, realDt) {
      const M = him();
      // (laid down of itself: he is gone, or brought down; or they are felled under it)
      if (on && (!M || M.phase !== 'ally' || !M.entity.alive)) end('gone');
      if (on && (player.felled || downed?.())) end('felled');
      // (their wheel, like his: made once his shape is there, by the program his is drawn with)
      if (!wheel && M?.ready) { wheel = M.wheelAgain(); if (wheel) { wheel.wheel.scale.setScalar(0.001); scene.add(wheel.pivot); } }
      shown += ((on ? 1 : 0) - shown) * Math.min(1, realDt * (on ? 3.2 : 4.5));
      strain = Math.max(0, strain - realDt * 1.6); flash = Math.max(0, flash - realDt * 1.2); bob += realDt;
      if (!wheel) return;
      const seen = shown > 0.01 && !api.hidden;
      wheel.wheel.visible = seen;
      if (!seen) return;
      const f = walker.feet, W = M?.wheel ?? null;
      // (over their head, a little behind it, as his is over his)
      wheel.pivot.position.set(f.x - Math.sin(walker.yaw) * 0.08, f.y + CROWN + OVER + 0.025 * Math.sin(bob * 1.3), f.z - Math.cos(walker.yaw) * 0.08);
      wheel.pivot.rotation.set(0.12 + 0.04 * Math.sin(bob * 0.7), walker.yaw, 0.03 * Math.sin(bob * 0.9), 'YXZ');
      // (it turns as his turns: a notch of his is a notch of theirs; and it trembles under what is borne)
      wheel.wheel.rotation.y = (W?.angle ?? 0) + strain * 0.05 * Math.sin(bob * 57);
      wheel.wheel.scale.setScalar(Math.max(0.001, shown) * SIZE);
      // (his wheel has turned for what they bore: theirs is lit for it, and its gold goes to his)
      if (M && on) { const n = M.adapt.turns; if (n > turnsWas) { flash = 1; if (W) motes(22, W.at); } turnsWas = n; }
      const o = wheel.own;
      o.uInk.value = Math.max(0, 1 - shown * 1.4);
      o.uAdapt.value.set(0.5, shown * (0.34 + 0.14 * Math.sin(air.uniforms.uNow.value * 3.1)) + 1.2 * strain + 1.5 * flash);
    },
  };
  return api;
}
