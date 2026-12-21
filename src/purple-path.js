// Purple moves in fixed four-metre steps. Altitude can change if the land
// moves, but the horizontal path is known as soon as the staff lets go.
// Keep at most three precomputed shapes ahead. Never wait for a response.
// Work that misses a deadline follows the same math on the main thread.
export function createPurplePath(grid, reach, widthAt, depth, lip) {
  const pending = new Map(), counts = { used: 0, missed: 0, errors: 0 };
  let worker = null, id = 0, passed = 0, issue = null;
  let disabled = !grid || typeof Worker === 'undefined' || new URLSearchParams(globalThis.location?.search).has('syncPurple');

  function stop() {
    id++;
    issue = null;
    pending.clear();
  }
  function dispose() {
    disabled = true;
    worker?.terminate();
    worker = null;
    stop();
  }
  function fail() {
    dispose();
    counts.errors++;
  }
  function warm() {
    if (worker || disabled) return;
    try {
      worker = new Worker(new URL('./meadow/line-worker.js', import.meta.url), { type: 'module', name: 'Purple terrain' });
      worker.onerror = e => { e.preventDefault(); fail(); };
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }) => {
        if (data.id === id && data.d > passed) pending.set(data.d, data.plan);
      };
    } catch { fail(); }
  }
  function start(origin, dir) {
    stop();
    if (!worker) return;
    passed = 0;
    const x = origin.x, z = origin.z, dx = dir.x, dz = dir.z;
    const point = d => [x + dx * d, z + dz * d];
    issue = d => {
      if (d > reach) return;
      try {
        worker.postMessage({ id, d, grid, a: point(d - 4), b: point(d), width: widthAt(d), depth, lip });
      } catch { fail(); }
    };
    for (let d = 4; d <= 12; d += 4) issue?.(d);
  }
  function take(d) {
    const plan = pending.get(d);
    passed = d;
    pending.delete(d);
    if (plan) counts.used++;
    else counts.missed++;
    issue?.(d + 12);
    return plan;
  }
  return { warm, start, take, stop, dispose, counts };
}
