// Adaptation to any and all phenomena.
//
// What a thing that adapts has learned, and how. Every hit it survives is a phenomenon it is shown: fire, cold, a
// gust, a blast, a pull toward a point, time stopped, a cut, erasure, annihilation. It is shown each one again and
// again (`expose`); once it has seen enough of one, it takes it apart (`analysing`, for longer the more that one hurt
// it), and then it has it: the wheel turns one notch (a step, `onTurn`), that phenomenon does less to it from then on
// (`resist`), and most of whatever harm that phenomenon had done it since its last step is undone (`heals`), for adaptation is a healing
// as well as a learning. Four steps to each, and then that phenomenon does nothing to it at all.
//
// Shown a thing again while it takes it apart, it has it the sooner (though never in under `LEAST`); and for a while after
// it was last shown it, it goes on with it by itself, some of the way to the next step: but it takes being shown it again
// to come to it.
//
// How it fights, too, is changed by what it has learned (`level`): whoever uses this asks it, and acts on it.
//
// One phenomenon is taken apart at a time; the rest wait their turn. It is not tied to any one creature.

/** The phenomena there are, and how each is named where it is shown. */
export const PHENOMENA = {
  fire: { name: 'Fire' }, cold: { name: 'Frost' }, impact: { name: 'Blows' }, wind: { name: 'Wind' }, blast: { name: 'Blast' }, gravity: { name: 'Gravity' },
  time: { name: 'Stopped time' }, slash: { name: 'The Cleave' }, void: { name: 'Hollow Purple' }, nova: { name: 'Annihilation' },
  // (and what is made to grow over him, where growth is poured)
  growth: { name: 'Growth' }, doom: { name: 'Doom' },
  // (this game's spells, each its own: what he learns of one is nothing against another)
  stone: { name: 'Earth' }, space: { name: 'Sky' }, cloth: { name: 'Cloth of the Sky' }, red: { name: 'Red: Blast' }, blue: { name: 'Blue: Crush' },
  zoltraak: { name: 'Zoltraak' }, shrine: { name: 'The Shrine' }, lattice: { name: 'Flying Cuts' }, barrage: { name: 'Black Cuts' }, stand: { name: 'The Stand' },
  // (Sister Lize's, each its own: her fire, her bident, her chains, her glass, and her hands)
  ember: { name: 'Embers' }, bident: { name: 'The Bident' }, chain: { name: 'Chains' }, vespers: { name: 'Vespers' }, ash: { name: 'Ash Hands' },
  // (and her arrow: shown it once, there is nothing left of him to have learned it)
  compline: { name: 'Compline' },
  // (Gilgamesh's, each its own: what his treasury throws, his sickle-sword, and the Parting; his chains are chains)
  treasure: { name: 'The Treasury' }, sickle: { name: 'The Sickle' }, parting: { name: 'The Parting' },
  // (the Penitent's: his canes and his thorned hand; and what comes up out of the ground)
  briar: { name: 'The Briar' }, thicket: { name: 'The Thicket' },
  blood: { name: 'The Blood' }, masquerade: { name: 'The Masquerade' },
  // (Limitless, each of its five uses its own: "adapte mahoraga à ces nouveaux sorts, chaque variation donc 5". Blue held and
  // Red held are `blue` and `red`, above; these are Blue clicked, Red clicked, and the two made one)
  lapse: { name: 'Blue: Pull' }, redshot: { name: 'Red: Shot' }, nuke: { name: 'Great Hollow Purple' },
  // (the Unlimited Void, the Domain's fourth: each one he stands in holds him less, and the fourth he breaks)
  unlimited: { name: 'Unlimited Void' },
  // (Astral Firmament: the falling stars, the constellations and the two great stars)
  cosmos:     { name: 'Falling Stars' },
  orion:      { name: 'Arrow of Orion' },
  ursa:       { name: 'Seven Stars' },
  cassiopeia: { name: 'Crown of Nova' },
  scorpius:   { name: 'Sting of Antares' },
  draco:      { name: 'Breath of Draco' },
  helix:      { name: 'Helix Nebula' },
  pillars:    { name: 'Pillars of Creation' },
};
/** How much of a phenomenon still reaches it, at each step it has taken toward it. */
export const RESIST = [1, 0.5, 0.24, 0.07, 0];
export const STEPS = 4;
/** The least it takes to take a thing apart (s); how long after being shown it, it goes on by itself (s), how fast (a second), and how much of the way. */
const LEAST = 0.9, FRESH = 15, ALONE = 3, ALONE_MOST = 0.6;

export function createAdaptation({ need = [140, 260, 420, 600], heals = 0.75, onTurn = null, onAnalyse = null } = {}) {
  const of = {};
  const queue = [];
  let now = null, t = 0, age = 0, gap = 0, turns = 0;
  const get = (k) => (of[k] ??= { kind: k, exposure: 0, level: 0, wound: 0, fresh: 0 });
  const api = {
    /** How many steps it has taken, in all (the wheel's notches). */
    get turns() { return turns; },
    /** What it is taking apart now, and how far (0 to 1); null if nothing. */
    get analysing() { return now ? { kind: now.kind, k: Math.min(1, t / now.dur) } : null; },
    /** Every phenomenon it has been shown, with how far it has come toward each, for whoever shows it. */
    get known() { return Object.values(of).filter((o) => o.exposure > 0 || o.level > 0).map((o) => ({ kind: o.kind, level: o.level, toward: o.level >= STEPS ? 1 : Math.min(1, o.exposure / need[o.level]), analysing: now?.kind === o.kind })); },
    level(k) { return of[k]?.level ?? 0; },
    /** So many steps toward k at once (for the tools that look at him: tools/mahoraga-try.mjs). */
    teach(k, n) { get(k).level = Math.max(0, Math.min(STEPS, n)); },
    resist(k) { return RESIST[Math.min(STEPS, of[k]?.level ?? 0)]; },
    /**
     * It was shown so much of a phenomenon (`raw`: as it came; `dealt`: what of it got through). `most`, if given: no
     * more of it than brings it so many steps further on (what would have ended it, borne for it by another: burden.js).
     */
    expose(k, raw, dealt = 0, most = 0) {
      const o = get(k);
      if (o.level >= STEPS) return;
      if (raw > 0) o.fresh = FRESH;
      if (most > 0) { let room = -o.exposure; for (let i = o.level; i < Math.min(STEPS, o.level + most); i++) room += need[i]; raw = Math.min(raw, Math.max(0, room)); }
      if (now?.kind === k) t += raw / 300;
      o.exposure += raw; o.wound += dealt;
      if (o.exposure >= need[o.level] && now?.kind !== k && !queue.includes(k)) queue.push(k);
    },
    update(dt) {
      gap = Math.max(0, gap - dt);
      for (const k in of) {
        const o = of[k];
        if (o.fresh <= 0 || o.level >= STEPS) continue;
        o.fresh -= dt;
        const most = need[o.level] * ALONE_MOST;
        if (o.exposure < most) o.exposure = Math.min(most, o.exposure + ALONE * dt);
      }
      if (!now && queue.length && gap <= 0) {
        const o = get(queue.shift());
        // (the more it hurt, the longer it takes to understand: a little under a second for a scratch, up to six for what all but killed it)
        if (o.level < STEPS) { now = { kind: o.kind, dur: Math.min(6, LEAST + o.wound / 380) }; t = age = 0; onAnalyse?.(o.kind, now.dur); }
      }
      if (now) {
        t += dt; age += dt;
        if (t >= now.dur && age >= LEAST) {
          const o = get(now.kind), heal = o.wound * heals;
          o.exposure = Math.max(0, o.exposure - need[o.level]); o.level++; o.wound = 0; turns++;
          now = null; gap = 0.45;
          onTurn?.(o.kind, o.level, heal);
          if (o.level < STEPS && o.exposure >= need[o.level]) queue.push(o.kind);
        }
      }
    },
    /** All of it forgotten (a new one is called up). */
    clear() { for (const k of Object.keys(of)) delete of[k]; queue.length = 0; now = null; t = age = gap = 0; turns = 0; },
  };
  return api;
}
