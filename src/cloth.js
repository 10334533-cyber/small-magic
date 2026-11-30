// Takako Uro's Domain Expansion (Jujutsu Kaisen): Cloth of the Sky. (domain.js raises it: the Domain held, and
// Sky Manipulation's key, 3.)
//
// Within it all of space is one cloth that only she can work. Nothing in it is struck: it is the space that is
// changed. Sky Manipulation is hers at any distance: with the left button the space is taken where she clicks, as
// far as the look goes, and while the button is held the mouse moves a cursor over the view (the view itself held
// still) that draws it out from there, as the hand draws it out up close (sky.js, taken `far`); let go, it is sent
// on the way it was drawn, with whatever it caught. The other button is Thin Ice Breaker, as ever, before her.
// What is thrown at her in it is taken in the cloth of its own accord, wherever it is, kept turning about her a
// moment, and sent back at whoever threw it. And for whoever is in it with her, nothing is where it seems: where they
// aim is not where she is, and now and then the space they stand in is folded and they are somewhere else (before
// her, off to one side, or turned over and thrown back along their own way), so that they never come to her and
// their blows go wide. (rival.js asks `skew` where it should aim, and is moved by `fold`.)
//
// What is seen (page.js cloth): within the dome every surface rippling in slow folds; its wall the sky itself
// woven, warp and weft, with seams of every colour; a fold, a ring of bent space for a moment.
import * as THREE from 'three';

/** Kept about her: so far out (m); for so long before it is sent back (s); folds of space about whoever is in it, every so often (s). */
const ORBIT = [3.2, 6.2], KEEP = [1.2, 2.2], FOLD_EVERY = [1.5, 2.8];

export function createCloth({ world, fx, camera, heard, glass }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  const hooks = { rival: null, me: null, foes: null, mine: null, held: null };
  const C = V(), tmp = V(), aimSkew = V();
  let R = 30, on = 0, live = false, t = 0, shake = 0, foldT = 1.2, flipT = 0;
  // the cursor, while the left button is held: as turns from the middle of the view (x right, y down)
  const brush = new THREE.Vector2();
  let armed = false, steering = false, wasDown = false;
  // what is kept turning about her
  const kept = [];
  // the last fold, for the eye: where (world), how long ago (s)
  const foldAt = V(); let foldAge = 9;

  const chestOf = (rv, out) => out.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z);
  const herChest = (out) => { const f = hooks.me?.() ?? camera.position; return out.set(f.x, f.y + 1.2, f.z); };
  const posOf = (k) => (k.kind === 'purple' ? k.o.centre : k.o.p);
  /** One that is kept, sent: toward `to`, and ours. */
  function send(k, to) {
    const p = posOf(k), d = to ? V().subVectors(to, p).normalize() : V(rnd(1), 0.3, rnd(1)).normalize();
    if (k.kind === 'bolt') { k.o.v.copy(d).multiplyScalar(46); k.o.life = 0; hooks.mine?.bolts?.push(k.o); }
    else if (k.kind === 'zolt') hooks.mine?.zolt?.give?.(Object.assign(k.o, { v: d }));
    else k.o.keep(null, d);
    fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.12, size: [0.6, 2], colour: [1.6, 1.6, 1.8], alpha: 0.9 });
  }

  /** Space folded: whoever is in it is somewhere else at once. Seen as a ring of bent space, glass, a sound. */
  function fold(to, kind) {
    const rv = hooks.rival; if (!rv?.present) return;
    const from = chestOf(rv, V());
    glass?.(from.clone().add(V(0, -0.8, 0)), from.clone().add(V(0, 0.8, 0)), 3, 24);
    rv.fold?.(to);
    if (kind === 'flip') { rv.knock(V(rnd(6), 16, rnd(6)), 0.8, 2); rv.warded?.(6, null, 0); flipT = 1.4; }
    else if (kind === 'turn') { const a = Math.random() * 6.283; rv.knock(V(Math.cos(a) * 12, 4, Math.sin(a) * 12), 0.6, 3); }
    foldAt.copy(to).setY(to.y + 1.1); foldAge = 0;
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, s = 3 + 5 * Math.random(); fx.spawn({ kind: 1, x: foldAt.x, y: foldAt.y, z: foldAt.z, vx: Math.cos(a) * s, vy: rnd(3), vz: Math.sin(a) * s, life: 0.5, size: [0.1, 0.03], colour: [1.3 + rnd(0.3), 1.4, 1.6], drag: 2 }); }
    fx.spawn({ kind: 6, x: foldAt.x, y: foldAt.y, z: foldAt.z, life: 0.2, size: [2.5, 4.5], colour: [1.4, 1.5, 1.8], alpha: 0.6 });
    shake = Math.max(shake, 0.25);
    heard?.('zoltraak', { what: 'fire' });
  }
  /** Whoever is in it, folded somewhere: before her (space folds back to her), off to one side, or turned over. */
  function foldSomewhere() {
    const rv = hooks.rival; if (!rv?.present) return;
    const me = herChest(V()), them = chestOf(rv, V()), toThem = V().subVectors(them, me).setY(0);
    if (toThem.lengthSq() < 1e-4) toThem.set(0, 0, 1); toThem.normalize();
    const r = Math.random(), to = V();
    if (r < 0.4) { to.copy(me).addScaledVector(toThem, 4.5); }
    else if (r < 0.75) { const side = V(-toThem.z, 0, toThem.x).multiplyScalar(Math.random() < 0.5 ? -1 : 1); to.copy(them).addScaledVector(side, 9 + 6 * Math.random()).addScaledVector(toThem, 4 * Math.random()); }
    else { to.copy(them); }
    // (inside it, and on the land)
    tmp.subVectors(to, C).setY(0); if (tmp.length() > R * 0.85) to.copy(C).addScaledVector(tmp.normalize(), R * 0.85);
    to.y = Math.max(world.ground(to.x, to.z), world.water) + 0.05;
    fold(to, r < 0.4 ? 'near' : r < 0.75 ? 'turn' : 'flip');
  }

  const api = {
    /** Whom it works on: { present, feet, knock(v, secs, drag), fold(at), warded(n) }. */
    set rival(r) { hooks.rival = r; },
    /** Where she stands: fn() gives her feet. */
    set me(fn) { hooks.me = fn; },
    /** What is thrown at her: fn() gives { bolts: [lists of { p, v }], zolts: [Zoltraaks, with take(test)], purples: [Hollow Purples] }. */
    set foes(fn) { hooks.foes = fn; },
    /** Hers, to which what she keeps goes when it is sent back: { bolts (the list), zolt (her Zoltraak) }. */
    set mine(o) { hooks.mine = o; },
    /** Whether the rival is held in her strand just now (then it is not folded away): fn() says. */
    set held(fn) { hooks.held = fn; },
    /** Whether it stands, its middle and its size, how much of it there is (0 to 1). */
    get live() { return live; }, get centre() { return C; }, get radius() { return R; }, get on() { return on; }, get t() { return t; },
    get shake() { return shake; },
    /** How many it keeps turning about her (for checks). */
    get kept() { return kept.length; },
    /** For the page: the last fold (where, how long ago). */
    get foldAt() { return foldAt; }, get foldAge() { return foldAge; },
    /** Whether the spell in hand is hers this frame (spells.js says so each frame). */
    set armed(v) { armed = Boolean(v); },
    /** The mouse, while the left button is held in it: the cursor moved, not the view. Says whether it took it. */
    steer(dx, dy) {
      if (!live || !armed || !steering) return false;
      const half = (camera.fov * Math.PI) / 360, wide = Math.atan(Math.tan(half) * camera.aspect);
      brush.x = THREE.MathUtils.clamp(brush.x + dx, -wide * 0.97, wide * 0.97);
      brush.y = THREE.MathUtils.clamp(brush.y + dy, -half * 0.95, half * 0.95);
      return true;
    },
    /** The cursor, for one who draws without a mouse: as turns from the middle of the view (x right, y down). */
    brushTo(x, y) { brush.set(x, y); },
    /** Whether the cursor is out (the left button held in it), and where it is on the view (-1 to 1 each way, y up). */
    get cursor() { const half = Math.tan((camera.fov * Math.PI) / 360); return steering ? { x: Math.tan(brush.x) / (half * camera.aspect), y: -Math.tan(brush.y) / half } : null; },
    /** Where the cursor points: a way out from the eye. */
    aimDir(out) { return out.set(Math.tan(brush.x), -Math.tan(brush.y), -1).normalize().applyQuaternion(camera.quaternion); },
    /** Each frame, while it stands and the spell in hand is hers: the left button (it holds the cursor while held). */
    input(down) {
      if (!live) { wasDown = down; steering = false; return; }
      if (down && !wasDown) brush.set(0, 0);
      steering = down; wasDown = down;
    },
    /**
     * Where whoever is in it should aim, at `out` (they would aim there): moved off it, turning, and for a moment
     * after they are turned over, turned right round, behind themselves (from: where they aim from).
     */
    skew(out, from = null) {
      if (!live || on < 0.5) return out;
      const rv = hooks.rival; if (!rv?.present || tmp.subVectors(rv.feet, C).setY(0).length() > R) return out;
      const m = 4 + 3 * Math.sin(t * 0.9);
      aimSkew.set(Math.sin(t * 0.7) * m, Math.sin(t * 1.3) * 1.6 + 0.8, Math.cos(t * 0.8) * m);
      out.add(aimSkew);
      if (flipT > 0 && from) out.sub(from).multiplyScalar(-1).add(from);
      return out;
    },
    clear() { live = false; on = 0; steering = false; for (const k of kept) if (k.kind === 'purple') k.o.keep(null); kept.length = 0; foldAge = 9; },
    /** Each frame: the domain (domain.js) when it is hers and stands, else null. */
    update(dt, realDt, domain) {
      t += realDt; foldAge += realDt; flipT = Math.max(0, flipT - realDt); shake = Math.max(0, shake - realDt * 2);
      const want = domain && (domain.phase === 'rise' || domain.phase === 'live') ? 1 : 0;
      if (domain) { C.copy(domain.centre); R = domain.radius; }
      on += (want - on) * Math.min(1, realDt * (want > on ? 2.2 : 3));
      const was = live; live = want > 0 && domain.phase === 'live';
      if (!armed || !live) steering = false;
      if (was && !live) {
        // it falls: what is kept sent at whoever was in it
        const rv = hooks.rival, to = rv?.present ? chestOf(rv, V()) : null;
        for (const k of kept) send(k, to);
        kept.length = 0;
      }
      if (on < 0.002 || !live || dt <= 0) return;
      const rv = hooks.rival, foes = hooks.foes?.() ?? {};
      // what is thrown at her, anywhere in it, taken in the cloth and kept a moment
      const inIt = (p) => tmp.subVectors(p, C).length() < R;
      const keep = (kind, o, r = ORBIT[0] + (ORBIT[1] - ORBIT[0]) * Math.random(), h = Math.random() * 2.4 - 0.4) => kept.push({ kind, o, a: Math.random() * 6.283, r, h, seed: Math.random() * 6.283, left: KEEP[0] + (KEEP[1] - KEEP[0]) * Math.random() });
      for (const list of foes.bolts ?? []) for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (inIt(b.p) && kept.length < 40) { list.splice(i, 1); keep('bolt', b); } }
      for (const z of foes.zolts ?? []) for (const s of z?.take?.((p) => inIt(p) && kept.length < 40) ?? []) keep('zolt', s);
      for (const pu of foes.purples ?? []) if (pu && pu.phase === 'fly' && !pu.held && !kept.some((k) => k.o === pu) && inIt(pu.centre)) keep('purple', pu, ORBIT[1] + 2, 2.5);
      // kept turning about her, each its own way round, a little astir; then sent back at whoever threw it
      const me = herChest(V()), back = rv?.present ? chestOf(rv, V()) : null;
      for (let i = kept.length - 1; i >= 0; i--) {
        const k = kept[i];
        k.left -= realDt;
        if (k.left <= 0) { send(k, back); kept.splice(i, 1); heard?.('zoltraak', { what: 'fire' }); continue; }
        k.a += realDt * (0.9 + 0.5 * Math.sin(k.seed)) * (k.seed > 3.14 ? 1 : -1);
        tmp.set(me.x + Math.cos(k.a) * k.r, me.y + k.h + Math.sin(t * 1.7 + k.seed) * 0.3, me.z + Math.sin(k.a) * k.r);
        if (k.kind === 'purple') { k.o.keep(tmp); continue; }
        k.o.p.lerp(tmp, Math.min(1, realDt * 5));
        if (k.kind === 'bolt') { k.o.v.set(0, 0, 0); k.o.life = 0; }
        if (Math.random() < 20 * realDt) fx.spawn({ kind: 1, x: k.o.p.x, y: k.o.p.y, z: k.o.p.z, vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.25, size: [0.05, 0.012], colour: [1.2 + rnd(0.4), 1.3, 1.6] });
      }
      // and whoever is in it with her is folded, now and then, somewhere else
      if (rv?.present && !hooks.held?.() && tmp.subVectors(rv.feet, C).setY(0).length() < R) { foldT -= realDt; if (foldT <= 0) { foldSomewhere(); foldT = FOLD_EVERY[0] + (FOLD_EVERY[1] - FOLD_EVERY[0]) * Math.random(); } }
      if (Math.random() < 6 * realDt) { const a = Math.random() * 6.283, d = R * Math.sqrt(Math.random()); const x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; fx.spawn({ kind: 3, x, y: world.ground(x, z) + 1 + Math.random() * 8, z, vx: rnd(0.6), vy: 0.3, vz: rnd(0.6), life: 2.5, size: [0.08, 0.02], colour: [1.2 + rnd(0.4), 1.3, 1.6] }); }
    },
  };
  return api;
}
