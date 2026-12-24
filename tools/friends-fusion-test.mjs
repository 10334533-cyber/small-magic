// node --test tools/friends-fusion-test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, PerspectiveCamera, Scene } from 'three';
import { createFusion } from '../src/friends/fusion.js';

globalThis.location = new URL('http://127.0.0.1/' + 'a'.repeat(32) + '/?sandbox&friends=host');
const { createRed } = await import('../src/red.js');
const { createPurple } = await import('../src/purple.js');
const { createLodestar } = await import('../src/lodestar.js');
const { createAir } = await import('../src/air.js');
const { createFx } = await import('../src/fx.js');

const direction = new Vector3(0, 0, -1);
function seat(host = true, author = 0) {
  const scene = new Scene(), camera = new PerspectiveCamera(), air = createAir(), fx = createFx(air, () => 2);
  const packets = [], cues = [];
  const world = {
    bounds: {x0: -320, x1: 320, z0: -288, z1: 288},
    trees: [null], nearTrees: () => [], ground: () => 0, water: -99, dugLater: [1],
    mark() {}, dig() {}, gash() {}, tellDug() {},
  };
  const env = {scene, world, camera, air, fx, heard: k => cues.push(k)};
  const shot = {red: createRed(env), purple: createPurple(env)};
  const star = createLodestar(env);
  const centre = new Vector3(0, 10, -20);
  const blue = {
    red: {}, purple: {phase: 'idle'}, lodestar: star,
    spells: { broken(t) { assert.equal(t, 3); cues.push('released'); } },
  };
  const localRed = host === (author === 0);
  const fusion = createFusion({
    local: localRed ? shot : blue, caster: localRed ? blue : shot, host, fx,
    ready: () => true, send(m) { packets.push(structuredClone(m)); },
  });
  camera.position.set(0, 10, 0);
  star.begin(centre, camera.position);
  star.lead(centre, camera.position, direction, {dist:20}, camera.position);
  star.update(.48, .48, camera);
  assert.equal(star.phase, 'out');
  return {fusion, shot, blue, star, cues, packets, world};
}

test('Red crossing another held Blue starts a single real Purple with no Red hit or Blue explosion', () => {
  const {fusion, shot, star, cues, packets, world} = seat();
  const hit = {point: new Vector3(0, 10, -50)};
  const tip = new Vector3(0, 9.64, 0);
  for (let i = 0; i < 30; ++i) {
    shot.red.update(.08, i < 20, tip, direction, hit);
    fusion.tick();
  }
  assert.equal(fusion.count, 1);
  assert.equal(packets.length, 1);
  assert.equal(shot.red.phase, 'idle');
  assert.equal(star.phase, 'idle');
  assert.equal(shot.purple.phase, 'flight');
  assert(shot.purple.heading.distanceTo(direction) < 1e-6);
  assert.equal(cues.filter(k => k === 'purpleFire').length, 1);
  assert(!cues.includes('redImpact') && !cues.includes('lodeBurst'));
  assert(cues.includes('released'));
  assert.deepEqual(world.dugLater, [1]);
  fusion.dispose();
  assert.equal(shot.red.intercept, undefined);
});

test('blocked, glancing and busy casts do not consume either spell', () => {
  const {shot, star, fusion} = seat();
  const p = new Vector3(0, 10, 0);
  assert.equal(shot.red.intercept(p, direction, 19.95, true), false);
  assert.equal(shot.red.intercept(p.clone().setX(3), direction, 30, false), false);
  shot.purple.phase = 'wind';
  assert.equal(shot.red.intercept(p, direction, 30, false), false);
  assert.equal(star.phase, 'out');
  assert.equal(fusion.count, 0);
});

test('a moving Blue and guest Red crossing between draws fuse once on both screens', () => {
  const host = seat(true, 1), guest = seat(false, 1);
  const p = new Vector3(0, 10, -16);
  host.star.centre.x = 3;
  assert.equal(host.shot.red.intercept(p, direction, 0, false), false);
  host.star.centre.x = -3;
  assert.equal(host.shot.red.intercept(p, direction, 8, false), true);
  const m = host.packets[0];
  assert.equal(m.by, 1);
  assert.deepEqual(m.p, [0, 10, -20]);
  assert.equal(guest.shot.red.intercept, undefined);
  guest.fusion.receive({...m, d:[0,0,0]});
  assert.equal(guest.fusion.count, 0);
  guest.fusion.receive(m);
  guest.fusion.receive(m);
  assert.equal(guest.fusion.count, 1);
  assert.deepEqual(guest.fusion.last, host.fusion.last);
  assert.equal(guest.shot.purple.phase, 'flight');
  assert.equal(guest.star.phase, 'idle');
  host.fusion.reset();
  assert.equal(host.fusion.count, 0);
});
