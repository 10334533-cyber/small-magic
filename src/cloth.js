// Takako Uro's Domain Expansion (Jujutsu Kaisen): Cloth of the Sky. (domain.js raises it: the Domain held, and
// Sky Manipulation's key, 3.)
//
// Within it all of space is one cloth that only she can work. Nothing in it is struck: it is the space that is
// changed. What is thrown at her in it is taken in the cloth of its own accord, wherever it is, and kept turning
// about her (the other button throws all of it at once where she looks; with nothing kept, it folds the space where
// she looks to her: whoever stands there is brought before her). With the left button held she draws in it, as far
// as the look goes: a fold of space along the way drawn, that stands a few seconds. Whatever comes into a fold is
// carried along it at once to its end and thrown on from there; a shot that crosses one is turned along it, and is
// hers. And for whoever is in it with her, nothing is where it seems: where they aim is not where she is, now and
// then the space they stand in is folded and they are somewhere else (before her, off to one side, or turned over
// and thrown back along their own way), so that they never come to her and their blows go wide. (rival.js asks
// `skew` where it should aim, and is moved by `fold`.)
//
// What is seen (page.js cloth): within the dome every surface rippling in slow folds; its wall the sky itself
// woven, warp and weft, with seams of every colour; the ways drawn, bands of bent space; a fold, a ring of it.
import * as THREE from 'three';

/** Drawing: a point every so many metres, so many at most to a way; how many ways stand at once, how long each (s); how far the look reaches (m). */
const STEP = 1.6, MAX_PTS = 40, WAYS = 3, WAY_LIFE = 6, REACH = 160;
/** A fold carries whoever is in it this fast (m/s), and throws them on at its end so hard (m/s). */
const CARRY = 55, THROW = 28;
/** Kept about her: so far out (m), so high; folds of space about whoever is in it, every so often (s). */
const ORBIT = [3.2, 6.2], FOLD_EVERY = [1.5, 2.8];

export function createCloth({ world, ruin, fx, camera, heard, impact, glass }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = fx.rnd;
  const hooks = { rival: null, me: null, foes: null, mine: null };
  const C = V(), tmp = V(), tmp2 = V(), aimSkew = V();
  let R = 30, on = 0, live = false, t = 0, shake = 0, foldT = 1.2, flipT = 0;
  // the ways drawn: each its points (world), its age, how long it stands; the one being drawn
  const ways = [];
  let drawing = null, wasDown = false, wasAlt = false;
  // who is being carried along a way: the way, how far along (m)
  let carry = null;
  // what is kept turning about her
  const kept = [];
  // the last fold, for the eye: where (world), how long ago (s)
  const foldAt = V(); let foldAge = 9;
  // the ways laid for the page: three of eight points (seven and a gap), and their widths (m)
  const PATH = Array.from({ length: WAYS * 8 }, () => V()), PATHW = new Float32Array(WAYS * 8);

  const lengthOf = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += pts[i].distanceTo(pts[i - 1]); return L; };
  /** The point s metres along a way, and the way it goes there. */
  function along(pts, s, out, dir = null) {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const l = pts[i].distanceTo(pts[i - 1]);
      if (acc + l >= s || i === pts.length - 1) { const u = l > 1e-6 ? Math.max(0, Math.min(1, (s - acc) / l)) : 0; out.copy(pts[i - 1]).lerp(pts[i], u); if (dir) dir.subVectors(pts[i], pts[i - 1]).normalize(); return out; }
      acc += l;
    }
    out.copy(pts[0]); if (dir) dir.set(0, 0, 1); return out;
  }
  /** How near p comes to a way: the distance, and how far along it (m). */
  function near(pts, p) {
    let best = 1e9, at = 0, acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], ab = tmp.subVectors(b, a), l2 = Math.max(1e-8, ab.lengthSq()), u = Math.max(0, Math.min(1, tmp2.subVectors(p, a).dot(ab) / l2));
      const d = tmp2.copy(a).addScaledVector(ab, u).distanceTo(p), l = Math.sqrt(l2);
      if (d < best) { best = d; at = acc + u * l; }
      acc += l;
    }
    return { d: best, s: at };
  }
  const chestOf = (rv, out) => out.set(rv.feet.x, rv.feet.y + 1.1, rv.feet.z);
  const herChest = (out) => { const f = hooks.me?.() ?? camera.position; return out.set(f.x, f.y + 1.2, f.z); };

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

  /** Lay the ways for the page: each seven points along it (and a gap); widths in metres, thinning as it goes. */
  function lay() {
    const all = drawing && drawing.length > 1 ? [...ways.map((w) => ({ pts: w.pts, k: Math.min(1, w.t * 8) * Math.min(1, (w.life - w.t) / 0.6) })), { pts: drawing, k: 0.6 }] : ways.map((w) => ({ pts: w.pts, k: Math.min(1, w.t * 8) * Math.min(1, (w.life - w.t) / 0.6) }));
    const use = all.slice(-WAYS);
    for (let j = 0; j < WAYS; j++) {
      const w = use[j];
      for (let i = 0; i < 8; i++) { const q = j * 8 + i; if (!w || i === 7) { PATHW[q] = 0; continue; } const L = lengthOf(w.pts); along(w.pts, (L * i) / 6, PATH[q]); PATHW[q] = Math.max(0.001, 2.6 * w.k * on * (1 - 0.35 * Math.abs(i / 6 - 0.5) * 2)); }
    }
  }

  const api = {
    /** Whom it works on: { present, feet, knock(v, secs, drag), hold(at, stretch, dir), fold(at), warded(n) }. */
    set rival(r) { hooks.rival = r; },
    /** Where she stands: fn() gives her feet. */
    set me(fn) { hooks.me = fn; },
    /** What is thrown at her: fn() gives { bolts: [lists of { p, v }], zolts: [Zoltraaks, with take(test)], purples: [Hollow Purples] }. */
    set foes(fn) { hooks.foes = fn; },
    /** Hers, to which what she keeps goes when she throws it: { bolts (the list), zolt (her Zoltraak) }. */
    set mine(o) { hooks.mine = o; },
    /** Whether it stands, its middle and its size, how much of it there is (0 to 1). */
    get live() { return live; }, get centre() { return C; }, get radius() { return R; }, get on() { return on; }, get t() { return t; },
    get shake() { return shake; },
    /** How many it keeps turning about her; how many ways stand; who is being carried (for checks). */
    get kept() { return kept.length; }, get ways() { return ways.length; }, get carrying() { return Boolean(carry); },
    /** For the page: the ways (twenty-four points, world; widths, m; 0: none), the last fold (where, how long ago). */
    get path() { return PATH; }, get pathW() { return PATHW; }, get foldAt() { return foldAt; }, get foldAge() { return foldAge; },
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
    /**
     * Each frame, while it stands and the spell in hand is hers: the buttons, and the look (from the eye, along dir;
     * `hit`, where it first meets something, or null). Left held: a way drawn; the other: what is kept thrown, or the
     * space looked at folded to her.
     */
    input(down, alt, dir, hit, realDt) {
      if (!live) { wasDown = down; wasAlt = alt; drawing = null; return; }
      // (as far as the look goes: what it meets, else far out)
      let at = hit ? hit.clone() : camera.position.clone().addScaledVector(dir, REACH);
      // (whoever the look passes by on its way is in what is drawn: drawn across them, it goes through them)
      { const rv = hooks.rival; if (rv?.present) { const c = chestOf(rv, V()), o = camera.position, u = tmp.subVectors(c, o).dot(dir); if (u > 0 && u < o.distanceTo(at) + 1 && tmp2.copy(o).addScaledVector(dir, u).distanceTo(c) < 1.6 + u * 0.04) at = c; } }
      if (down) {
        if (!drawing) { drawing = [at.clone()]; heard?.('zoltraak', { what: 'gather' }); }
        else if (at.distanceTo(drawing[drawing.length - 1]) > STEP) { drawing.push(at.clone()); if (drawing.length > MAX_PTS) drawing.splice(1, 1); }
      } else if (wasDown && drawing) {
        if (drawing.length > 1 && lengthOf(drawing) > 3) { ways.push({ pts: drawing, t: 0, life: WAY_LIFE, took: false }); if (ways.length > WAYS) ways.shift(); shake = Math.max(shake, 0.2); heard?.('purple', { what: 'cut', p: drawing[drawing.length - 1].clone() }); }
        drawing = null;
      }
      if (alt && !wasAlt) {
        if (kept.length) {
          // all she keeps, thrown at once where she looks
          for (const k of kept) {
            const p = k.kind === 'purple' ? k.o.centre : k.o.p, d = V().subVectors(at, p).normalize();
            if (k.kind === 'bolt') { k.o.v.copy(d).multiplyScalar(46); k.o.life = 0; hooks.mine?.bolts?.push(k.o); }
            else if (k.kind === 'zolt') hooks.mine?.zolt?.give?.(Object.assign(k.o, { v: d }));
            else k.o.keep(null, d);
            fx.spawn({ kind: 6, x: p.x, y: p.y, z: p.z, life: 0.12, size: [0.6, 2], colour: [1.6, 1.6, 1.8], alpha: 0.9 });
          }
          kept.length = 0; shake = Math.max(shake, 0.35); heard?.('zoltraak', { what: 'fire' });
        } else {
          // nothing kept: the space looked at folded to her, and whoever is in it brought before her
          const rv = hooks.rival;
          if (rv?.present) {
            const c = chestOf(rv, V()), o = camera.position, d = tmp.subVectors(c, o), u = d.dot(dir);
            if (u > 0 && u < REACH && tmp2.copy(o).addScaledVector(dir, u).distanceTo(c) < 3 + u * 0.06) { const me = herChest(V()), toThem = V().subVectors(c, me).setY(0).normalize(); const to = me.addScaledVector(toThem, 4); to.y = Math.max(world.ground(to.x, to.z), world.water) + 0.05; fold(to, 'near'); foldT = FOLD_EVERY[0] + (FOLD_EVERY[1] - FOLD_EVERY[0]) * Math.random(); }
          }
        }
      }
      wasDown = down; wasAlt = alt;
      void realDt;
    },
    clear() { live = false; on = 0; ways.length = 0; drawing = null; carry = null; for (const k of kept) if (k.kind === 'purple') k.o.keep(null); kept.length = 0; PATHW.fill(0); foldAge = 9; },
    /** Each frame: the domain (domain.js) when it is hers and stands, else null. */
    update(dt, realDt, domain) {
      t += realDt; foldAge += realDt; flipT = Math.max(0, flipT - realDt); shake = Math.max(0, shake - realDt * 2);
      const want = domain && (domain.phase === 'rise' || domain.phase === 'live') ? 1 : 0;
      if (domain) { C.copy(domain.centre); R = domain.radius; }
      on += (want - on) * Math.min(1, realDt * (want > on ? 2.2 : 3));
      const was = live; live = want > 0 && domain.phase === 'live';
      if (was && !live) {
        // it falls: what is kept thrown at whoever was in it, the ways gone
        const rv = hooks.rival, to = rv?.present ? chestOf(rv, V()) : null;
        for (const k of kept) { const p = k.kind === 'purple' ? k.o.centre : k.o.p, d = to ? V().subVectors(to, p).normalize() : V(rnd(1), 0.3, rnd(1)).normalize(); if (k.kind === 'bolt') { k.o.v.copy(d).multiplyScalar(40); hooks.mine?.bolts?.push(k.o); } else if (k.kind === 'zolt') hooks.mine?.zolt?.give?.(Object.assign(k.o, { v: d })); else k.o.keep(null, d); }
        kept.length = 0; ways.length = 0; drawing = null;
        if (carry) { hooks.rival?.hold?.(null); carry = null; }
      }
      if (on < 0.002) { PATHW.fill(0); return; }
      if (live && dt > 0) {
        const rv = hooks.rival, foes = hooks.foes?.() ?? {};
        // what is thrown at her, anywhere in it, taken in the cloth and kept
        const inIt = (p) => tmp.subVectors(p, C).length() < R;
        for (const list of foes.bolts ?? []) for (let i = list.length - 1; i >= 0; i--) { const b = list[i]; if (inIt(b.p) && kept.length < 40) { list.splice(i, 1); kept.push({ kind: 'bolt', o: b, a: Math.random() * 6.283, r: ORBIT[0] + (ORBIT[1] - ORBIT[0]) * Math.random(), h: Math.random() * 2.4 - 0.4, seed: Math.random() * 6.283 }); } }
        for (const z of foes.zolts ?? []) for (const s of z?.take?.((p) => inIt(p) && kept.length < 40) ?? []) kept.push({ kind: 'zolt', o: s, a: Math.random() * 6.283, r: ORBIT[0] + (ORBIT[1] - ORBIT[0]) * Math.random(), h: Math.random() * 2.4 - 0.4, seed: Math.random() * 6.283 });
        for (const pu of foes.purples ?? []) if (pu && pu.phase === 'fly' && !pu.held && !kept.some((k) => k.o === pu) && inIt(pu.centre)) kept.push({ kind: 'purple', o: pu, a: Math.random() * 6.283, r: ORBIT[1] + 2, h: 2.5, seed: 0 });
        // kept turning about her, each its own way round, a little astir
        const me = herChest(V());
        for (const k of kept) {
          k.a += realDt * (0.9 + 0.5 * Math.sin(k.seed)) * (k.seed > 3.14 ? 1 : -1);
          tmp.set(me.x + Math.cos(k.a) * k.r, me.y + k.h + Math.sin(t * 1.7 + k.seed) * 0.3, me.z + Math.sin(k.a) * k.r);
          if (k.kind === 'purple') { k.o.keep(tmp); continue; }
          k.o.p.lerp(tmp, Math.min(1, realDt * 5));
          if (k.kind === 'bolt') { k.o.v.set(0, 0, 0); k.o.life = 0; }
          if (Math.random() < 20 * realDt) fx.spawn({ kind: 1, x: k.o.p.x, y: k.o.p.y, z: k.o.p.z, vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.25, size: [0.05, 0.012], colour: [1.2 + rnd(0.4), 1.3, 1.6] });
        }
        // the ways: whoever comes into one is carried along it at once and thrown on from its end
        for (let i = ways.length - 1; i >= 0; i--) { const w = ways[i]; w.t += realDt; if (w.t >= w.life) { if (carry?.way === w) { rv?.hold?.(null); carry = null; } ways.splice(i, 1); } }
        if (rv?.present && !carry) for (const w of ways) { if (w.took) continue; const c = chestOf(rv, V()), n = near(w.pts, c); if (n.d < 2.6) { carry = { way: w, s: n.s, L: lengthOf(w.pts) }; w.took = true; glass?.(c.clone(), c.clone().add(V(0, 1, 0)), 3, 18); heard?.('hitSoft'); break; } }
        if (carry && rv?.present) {
          carry.s += CARRY * realDt;
          const p = along(carry.way.pts, Math.min(carry.s, carry.L), V(), tmp2);
          rv.hold?.(p, 1.6, tmp2.clone());
          if (Math.random() < 40 * realDt) fx.spawn({ kind: 3, x: p.x + rnd(0.6), y: p.y + rnd(0.6), z: p.z + rnd(0.6), vx: rnd(1), vy: rnd(1), vz: rnd(1), life: 0.4, size: [0.1, 0.03], colour: [1.3, 1.4, 1.7] });
          if (carry.s >= carry.L) {
            rv.hold?.(null);
            rv.knock(tmp2.clone().setY(Math.max(0.15, tmp2.y)).normalize().multiplyScalar(THROW).setY(7), 0.9, 2);
            rv.warded?.(16, null, 0); impact?.hit(p.clone(), 0.08);
            foldAt.copy(p); foldAge = 0; shake = Math.max(shake, 0.5);
            heard?.('golem', { what: 'slam', x: p.x, z: p.z });
            carry = null;
          }
        } else if (carry) carry = null;
        // a shot of theirs that crosses a way is turned along it, and is hers
        for (const w of ways) {
          for (const list of foes.bolts ?? []) for (let i = list.length - 1; i >= 0; i--) { const b = list[i], n = near(w.pts, b.p); if (n.d < 2) { list.splice(i, 1); along(w.pts, n.s + 2, tmp, tmp2); b.v.copy(tmp2).multiplyScalar(Math.max(30, b.v.length())); hooks.mine?.bolts?.push(b); } }
        }
        // and whoever is in it with her is folded, now and then, somewhere else
        if (rv?.present && !carry && tmp.subVectors(rv.feet, C).setY(0).length() < R) { foldT -= realDt; if (foldT <= 0) { foldSomewhere(); foldT = FOLD_EVERY[0] + (FOLD_EVERY[1] - FOLD_EVERY[0]) * Math.random(); } }
        if (Math.random() < 6 * realDt) { const a = Math.random() * 6.283, d = R * Math.sqrt(Math.random()); const x = C.x + Math.cos(a) * d, z = C.z + Math.sin(a) * d; fx.spawn({ kind: 3, x, y: world.ground(x, z) + 1 + Math.random() * 8, z, vx: rnd(0.6), vy: 0.3, vz: rnd(0.6), life: 2.5, size: [0.08, 0.02], colour: [1.2 + rnd(0.4), 1.3, 1.6] }); }
      }
      lay();
    },
  };
  return api;
}
