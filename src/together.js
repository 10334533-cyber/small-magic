// Friends in the sandbox (together-net.js carries the words): each friend is seen as a wizard of their own, and every
// spell of theirs is cast here by a staff of their own, as they cast it there.
//
// Each friend is given a whole kit (main.js `kitFor`): their own copy of each spell, a body that stands for theirs
// (a Walker: Zenith and the others lift and carry the one who cast them), an eye of their own (a camera: spells are
// aimed from where they look) and a staff whose head is their wizard's. What they press, let go and choose is said
// as it happens (events: certain, and in order); where they stand and look is said each tick (the newest wins), and
// eased between ticks. So no spell needs a word of its own: what is cast here is what their own page casts, from the
// same place, the same way, at the same moment give or take the way between.
//
// What breaks is the meadow's, and the meadow is one: each page breaks its own as the spells say, the same.
//
// Not yet with friends: Doom (it takes the meadow and both wizards), Time (it is the meadow's own clock) and Rift
// (it takes over the eye). A friend's are not cast here; your own still are, and are seen by you alone.
import * as THREE from 'three';
import { SPELLS } from './spells.js';
import { Walker } from './player.js';

export const ALONE_SPELLS = new Set(['doom', 'time', 'rift']);
const round = (v, k = 100) => Math.round(v * k) / k;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createTogether({ net, world, camera, walker, spells, wizards, kitFor, scene, labels = document.body }) {
  const friends = new Map();
  const tmpQ = new THREE.Quaternion(), headAt = V();

  // ---- what this page says of its own wizard, each tick ----
  function stateOut() {
    const f = walker.feet, v = walker.vel, e = camera.position, q = camera.quaternion;
    return { f: [round(f.x), round(f.y), round(f.z)], v: [round(v.x), round(v.y), round(v.z)], y: round(walker.yaw, 1000), p: round(walker.pitch ?? 0, 1000), g: walker.grounded ? 1 : 0, a: walker.aloft != null ? 1 : 0,
      e: [round(e.x), round(e.y), round(e.z)], q: [round(q.x, 1e4), round(q.y, 1e4), round(q.z, 1e4), round(q.w, 1e4)], s: spells?.selected ?? 0 };
  }

  // ---- a friend: their kit, made the first time they are heard of ----
  function make(id) {
    const name = net.state.peers.find((p) => p.id === id)?.name ?? 'Friend';
    const wiz = wizards?.make() ?? null;
    const body = new Walker(world);
    const eye = new THREE.PerspectiveCamera(camera.fov, camera.aspect, camera.near, camera.far);
    // (what their staff is doing, as their spells tell it: their wizard is shown doing it)
    const cast = { colour: '#58d8ff', power: 1, circle: 0, kick: 0 };
    const staff = {
      tip: (_eye, out) => (wiz ? wiz.held.heart(out) : out.copy(body.feet).setY(body.feet.y + 1.6)),
      cast: (colour, power, circle, kick) => { cast.colour = colour; cast.power = power; cast.circle = circle; cast.kick = kick; },
      update() {},
    };
    const kit = kitFor({ camera: eye, walker: body, staff, wiz });
    const label = document.createElement('div'); label.className = 'friend-tag'; label.textContent = name; labels.appendChild(label);
    const f = { id, name, wiz, body, eye, kit, cast, label, last: null, next: null, at: 0, down: false };
    friends.set(id, f);
    return f;
  }
  function unmake(id) {
    const f = friends.get(id); if (!f) return;
    try { f.kit.spells.release(); f.kit.spells.reset?.(); } catch { /* as it is */ }
    try { f.kit.dispose?.(); } catch { /* left in the scene: it is quiet */ }
    if (f.wiz) { f.wiz.body.visible = false; f.wiz.body.parent?.remove(f.wiz.body); }
    f.label.remove();
    friends.delete(id);
  }
  const friend = (id) => friends.get(id) ?? make(id);

  // ---- what is heard of them ----
  function heardState(id, s) {
    const f = friend(id);
    f.last = f.next ?? s; f.next = s; f.at = 0;
    if (f.kit.spells.selected !== s.s && !ALONE_SPELLS.has(SPELLS[s.s]?.key)) f.kit.spells.select(s.s);
  }
  function heardEvent(id, ev) {
    const f = friend(id), sp = f.kit.spells;
    if (ev.k === 'pr') { if (!ALONE_SPELLS.has(SPELLS[sp.selected]?.key)) { sp.press(); f.down = true; } }
    else if (ev.k === 'rl') { sp.release(); f.down = false; }
    else if (ev.k === 'sel') { if (!ALONE_SPELLS.has(SPELLS[ev.i]?.key)) sp.select(ev.i); }
    else if (ev.k === 'pick') f.kit.domain?.choose(ev.n);
    else if (ev.k === 'alt') sp.alt = Boolean(ev.v);
    else if (ev.k === 'st') { if (ev.w === 'cleave') f.kit.cleave?.steer(ev.x, ev.y); else if (ev.w === 'con') f.kit.constellation?.steer(ev.x, ev.y); }
    else if (ev.k === 'cancel') { if (ev.w === 'cleave') f.kit.cleave?.cancel(); else if (ev.w === 'spot') sp.cancelSpot(); }
  }

  // ---- each frame: their bodies and eyes eased to where they were last said to be, and their spells gone on with ----
  const lerp = (a, b, t) => a + (b - a) * t;
  function place(f, dt) {
    const a = f.last, b = f.next; if (!b) return false;
    f.at += dt; const t = Math.min(1, f.at / 0.05);
    const B = f.body;
    B.feet.set(lerp(a.f[0], b.f[0], t), lerp(a.f[1], b.f[1], t), lerp(a.f[2], b.f[2], t));
    B.vel.set(b.v[0], b.v[1], b.v[2]);
    let dy = b.y - a.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    B.yaw = a.y + dy * t; B.pitch = lerp(a.p, b.p, t);
    B.grounded = Boolean(b.g);
    if (!b.a) B.aloft = null;
    f.eye.position.set(lerp(a.e[0], b.e[0], t), lerp(a.e[1], b.e[1], t), lerp(a.e[2], b.e[2], t));
    tmpQ.set(b.q[0], b.q[1], b.q[2], b.q[3]);
    f.eye.quaternion.set(a.q[0], a.q[1], a.q[2], a.q[3]).slerp(tmpQ, t);
    f.eye.fov = camera.fov; f.eye.aspect = camera.aspect; f.eye.updateProjectionMatrix(); f.eye.updateMatrixWorld(true);
    return true;
  }
  function tag(f) {
    if (!f.wiz) { f.label.style.display = 'none'; return; }
    headAt.copy(f.body.feet); headAt.y += 2.35;
    const d = headAt.distanceTo(camera.position);
    headAt.project(camera);
    const on = headAt.z < 1 && Math.abs(headAt.x) < 1.1 && Math.abs(headAt.y) < 1.1 && d < 160;
    f.label.style.display = on ? '' : 'none';
    if (on) { f.label.style.transform = `translate(-50%, -100%) translate(${(headAt.x * 0.5 + 0.5) * innerWidth}px, ${(-headAt.y * 0.5 + 0.5) * innerHeight}px)`; f.label.style.opacity = String(Math.max(0.35, 1 - d / 160)); }
  }

  const css = document.createElement('style');
  css.textContent = `.friend-tag { position: fixed; left: 0; top: 0; z-index: 4; pointer-events: none; padding: .35vh 1vh; border-radius: 99px; font: 600 1.7vh/1 'Palatino Linotype', Georgia, serif; letter-spacing: .06em; color: #f7ecd4; background: rgba(10,7,22,.55); box-shadow: inset 0 0 0 .12vh rgba(241,217,164,.35); white-space: nowrap; }
    body.shot .friend-tag, body.menued .friend-tag { display: none !important; }`;
  document.head.appendChild(css);

  return {
    stateOut,
    heardState, heardEvent,
    peers(ids) { for (const id of [...friends.keys()]) if (!ids.includes(id)) unmake(id); },
    get count() { return friends.size; },
    get friends() { return [...friends.values()]; },
    /** Their bodies, before the spells: where they stand, and their wizards drawn so. */
    bodies(dt) {
      for (const f of friends.values()) {
        if (!place(f, dt)) { if (f.wiz) f.wiz.body.visible = false; continue; }
        if (f.wiz) {
          f.wiz.body.visible = true;
          const B = f.body, sel = SPELLS[f.kit.spells.selected ?? 0], pours = Boolean(sel?.pour);
          f.wiz.drive({ x: B.feet.x, y: B.feet.y, z: B.feet.z, yaw: B.yaw, vx: B.vel.x, vz: B.vel.z, grounded: B.grounded, levitating: B.aloft != null, circle: pours ? 0 : f.cast.circle, kick: pours ? 0 : f.cast.kick, pour: Boolean(f.kit.spells.cast?.pour), colour: f.cast.colour, power: f.cast.power });
          f.wiz.update(dt, camera);
          const k = f.kit;
          if (k.gaze?.busy) k.gaze.who(B.feet);
          if (k.smite?.busy) k.smite.who(B.feet, f.wiz.held.heart(V()), f.wiz.held.group.getWorldPosition(V()));
        }
        tag(f);
      }
    },
    /** Their spells that main.js goes on with itself (as it does yours: earth, constellation, vermilion). */
    sideSpells(dt, pace) {
      for (const f of friends.values()) { const k = f.kit; k.earth?.update(dt * pace, dt); k.constellation?.update(dt, dt); k.vermilion?.update(dt, dt, f.eye.position); }
    },
    /** Their spells: before yours, so that what all spells write to the air last is yours. */
    spellsUpdate(dt, pace) { for (const f of friends.values()) if (f.next) f.kit.spells.update(dt * pace, dt); },
    clear() { for (const id of [...friends.keys()]) unmake(id); },
  };
}
