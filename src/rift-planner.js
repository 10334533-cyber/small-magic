import { bankForces } from './rift-jobs.js';

// One worker per sandbox. Never wait for a message inside a frame. Result
// objects are scoped to one heading and discarded on cancel, reset or recast.
export function createPlanner(world, ruin) {
  let worker,
    id = 0,
    pending,
    snapshot;
  const jobs = { terrain: 0, tiles: 0, used: 0, strips: 0, localTerrain: 0, localStrips: 0, errors: 0 };
  const sizes = ruin?.bankSizes?.();
  const disabled = new URLSearchParams(location.search).has('syncRift');
  function fail() {
    worker?.terminate();
    worker = null;
    jobs.errors++;
  }
  function send(message) {
    if (worker)
      try {
        worker.postMessage(message);
      } catch {
        fail();
      }
  }
  if (!disabled && typeof Worker !== 'undefined')
    try {
      worker = new Worker(new URL('./rift-worker.js', import.meta.url), { type: 'module', name: 'Rift' });
      worker.onerror = (e) => {
        e.preventDefault();
        fail();
      };
      worker.onmessageerror = fail;
      worker.onmessage = ({ data: m }) => {
        if (m.id !== id) return;
        if (m.type === 'banks') {
          if (snapshot && !snapshot.local) snapshot.bins = m.bins;
        } else if (pending && !pending.invalid) {
          if (m.type === 'terrain') pending.payload = m.payload;
          if (m.type === 'fits') pending.fits = m.fits;
        }
      };
      send({ type: 'init', config: { ...world.faultConfig(), ...ruin?.bankGrid?.() }, sizes });
    } catch {
      fail();
    }
  function cancel() {
    id++;
    pending = snapshot = null;
  }
  function terrain(args, dugMap, revision, fallback) {
    cancel();
    const task = (pending = {});
    send({ type: 'terrain', id, args, dugMap });
    return {
      box: args.box,
      spring: args.spring,
      revision,
      work(rows, age = -1) {
        // Hold can last indefinitely. Only race the worker once release has
        // begun. A valid reply can supersede partial local rows until contact.
        if (!task.invalid && world.faultRevision() !== revision) {
          task.invalid = true;
          task.payload = task.fits = null;
          task.local = fallback();
        }
        if (rows !== Infinity && !task.local && (task.payload || (worker && age < 0.07))) return;
        if (!task.payload) {
          task.local ??= fallback();
          task.local.work(rows);
        }
        if (rows !== Infinity) return;
        if (task.payload) jobs.terrain++;
        else jobs.localTerrain++;
        const source = task.payload ?? task.local;
        for (const k of ['cells', 'heights', 'depth', 'surface', 'before']) this[k] = source[k];
        if (task.fits && world.faultRevision() === revision) {
          this.fits = task.fits;
          this.jobs = jobs;
          jobs.tiles += task.fits.size;
        }
        pending = null;
      },
    };
  }
  function banks(positions, origin, forward) {
    const task = (snapshot = {});
    const o = { x: origin.x, y: origin.y, z: origin.z },
      f = { x: forward.x, z: forward.z };
    // Structured cloning takes the snapshot immediately. Never transfer the
    // live solver's backing store. Keep a local copy only until a reply.
    send({ type: 'banks', id, positions, origin: o, forward: f });
    let copy = positions.slice();
    return (strip) => {
      if (task.bins) {
        copy = null;
        if (!task.local) jobs.strips++;
        else jobs.localStrips++;
        return task.bins[strip];
      }
      jobs.localStrips++;
      if (!worker || strip >= 2) {
        task.local = true;
        task.bins = bankForces(copy, sizes, o, f);
        return task.bins[strip];
      }
      return bankForces(copy, sizes, o, f, strip)[strip];
    };
  }
  return { terrain, cancel, banks, jobs };
}
