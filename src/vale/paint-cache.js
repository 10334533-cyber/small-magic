// A texture is claimed once. Null means its owner has already used the
// worker bytes or painted synchronously. Never retain a late second copy.
let queue;
export function paintQueue() {
  return queue ??= {};
}

export function takePaint(name, length) {
  const q = paintQueue(), pixels = q[name];
  q[name] = null;
  if (q.active?.every(key => q[key] === null)) q.stop();
  if (!(pixels instanceof Uint8Array) || pixels.length !== length) return;
  if (q.bench) performance.mark('vale:paint:' + name);
  return pixels;
}

// Only called at Bellwater startup. Launch before terrain generation can
// block module loading, without waiting for any part of the worker result.
export function warmPaint(bench = false, withStorm = false) {
  if (typeof Worker !== 'function') return;
  const q = paintQueue();
  if (q.stop) return;
  const request = {
    chart: q.chart !== null,
    clouds: q.clouds !== null,
    brush: q.brush !== null,
    portraits: q.portraits !== null,
    storm: withStorm && q.storm !== null,
  };
  const names = Object.keys(request), active = names.filter(name => request[name]);
  if (!active.length) return;

  let worker, timer;
  function close() {
    if (!worker) return;
    worker.onmessage = worker.onerror = worker.onmessageerror = null;
    worker.terminate();
    worker = null;
  }
  function stop() {
    close();
    clearTimeout(timer);
    for (const name of names) q[name] = null;
    q.active = q.stop = null;
  }
  try {
    worker = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module', name: 'Bellwater paint' });
    q.bench = bench;
    if (bench) performance.mark('vale:paint-start', { detail: request });
    q.active = active;
    q.stop = stop;
    timer = setTimeout(stop, 10000);
    worker.onerror = worker.onmessageerror = event => {
      event.preventDefault?.();
      stop();
    };
    worker.onmessage = ({ data }) => {
      if (!data) {
        // A loader that exits before using every texture can leave bytes
        // unclaimed. The timer releases those too.
        close();
        return;
      }
      const { name, pixels } = data;
      if (bench) performance.mark('vale:paint-ready:' + name);
      if (active.includes(name) && q[name] === undefined) q[name] = pixels;
    };
    worker.postMessage(request);
  } catch {
    // Worker construction can be blocked by the host's security policy.
    stop();
  }
}
