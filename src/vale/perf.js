// Shared by the F3 rolling window and offline replay reports. Ignore missing GPU samples, keep actual zeros.
export function summarizeFrames(rows) {
  const stat = (values) => {
    const a = values.filter(Number.isFinite).sort((x, y) => x - y),
      len = a.length;
    if (!len) return null;
    const pct = (p) => a[Math.ceil(p * len) - 1];
    return { n: len, mean: a.reduce((s, x) => s + x, 0) / len, p50: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: a[len - 1] };
  };

  const out = {};
  for (const key of ['interval', 'cpu', 'simulation', 'submit', 'glMs', 'calls', 'triangles', 'awake', 'effects', 'broken'])
    out[key] = stat(rows.map((x) => x[key]));
  out.fps = out.interval?.mean ? 1000 / out.interval.mean : null;
  // Long casts can hide a second of choppy destruction inside a good average.
  // Slide a full second ending at each presented frame. Interpolate the first
  // interval so 59.94 Hz displays don't randomly report whole lost frames.
  let slowest = Infinity;
  for (let i = 1, start = 0; i < rows.length; i++) {
    const left = rows[i].at - 1000;
    if (!(left >= rows[0].at)) continue;
    while (start + 1 < i && rows[start + 1].at <= left) start++;
    const span = rows[start + 1].at - rows[start].at;
    if (span > 0) slowest = Math.min(slowest, i - start - (left - rows[start].at) / span);
  }
  out.slowestSecondFps = Number.isFinite(slowest) ? slowest : null;
  for (const t of [17.5, 33.4, 50, 100]) out['over' + t] = rows.reduce((s, r) => s + (r.interval > t), 0);
  return out;
}

// F3: local development readout. Silent measurements via &bench, otherwise idle when hidden.
// Use begin -> render (immediately before post.render) -> end. No fence, gl.finish or synchronous pixel reads.
// This function is deliberately self-contained so tools/vale-bench.mjs can install the identical probe
// on our unmodified Meadow control, which has the same input.read -> post.render boundary.
export function createPerf(ctx, summary = summarizeFrames) {
  const { renderer } = ctx,
    info = renderer.info,
    gl = renderer.getContext();
  const q = new URLSearchParams(location.search),
    bench = q.has('bench');
  // With the Chromium frame limiter removed the GPU may span many more
  // submitted frames. Keep a bounded queue even if a driver never resolves.
  const queryLimit = bench ? 128 : 12;
  let showing = false,
    tracking = bench,
    autoReset = info.autoReset;
  let start = 0,
    cut = 0,
    last = 0,
    lastDraw = -Infinity,
    n = 0,
    seq = 0;
  let timer = null,
    begun = null,
    errors = 0,
    missed = 0;
  const queries = [],
    pool = [],
    ring = Array(300);
  let recording = null,
    panel,
    graph,
    body,
    style;
  const reset = () => {
    n = 0;
    last = 0;
    lastDraw = -Infinity;
  };
  function disposeQueries() {
    if (begun) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      gl.deleteQuery(begun);
      begun = null;
    }
    for (const { id } of queries) gl.deleteQuery(id);
    for (const id of pool) gl.deleteQuery(id);
    queries.length = pool.length = 0;
  }
  function enable() {
    timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    reset();
  }
  function poll() {
    if (!timer || !queries.length) return;
    if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
      errors++;
      disposeQueries();
      return;
    }
    while (queries.length && gl.getQueryParameter(queries[0].id, gl.QUERY_RESULT_AVAILABLE)) {
      const { id, row } = queries.shift();
      const ns = gl.getQueryParameter(id, gl.QUERY_RESULT);
      if (Number.isFinite(ns) && ns > 0) row.glMs = ns / 1e6;
      pool.push(id);
    }
  }
  function begin() {
    if (!tracking) return;
    if (start) {
      info.autoReset = autoReset;
      if (begun) disposeQueries();
    }
    poll();
    autoReset = info.autoReset;
    info.autoReset = false;
    info.reset();
    start = performance.now();
    cut = 0;
  }
  function render() {
    if (!tracking || !start) return;
    if (timer) {
      if (queries.length < queryLimit) {
        begun = pool.pop() ?? gl.createQuery();
        if (begun) gl.beginQuery(timer.TIME_ELAPSED_EXT, begun);
      } else missed++;
    }
    cut = performance.now();
  }
  function end() {
    if (!tracking || !start) return;
    const now = performance.now();
    const row = {
      frame: ++seq,
      at: start,
      interval: last ? start - last : null,
      cpu: now - start,
      simulation: cut ? cut - start : null,
      submit: cut ? now - cut : null,
      glMs: null,
      calls: info.render.calls,
      triangles: info.render.triangles,
    };
    if (begun) {
      gl.endQuery(timer.TIME_ELAPSED_EXT);
      queries.push({ id: begun, row });
      begun = null;
    }
    info.autoReset = autoReset;
    last = start;
    start = 0;
    ring[n++ % ring.length] = row;
    if (recording) {
      row.broken = ctx.ruin?.broken ?? ctx.destruction?.broken;
      row.awake = ctx.destruction?.moving ?? ctx.destruction?.awake;
      row.effects = ctx.fx?.count;
      if (recording.rows.length < 36000) recording.rows.push(row);
      else recording.overflow = true;
    }
    if (showing && now - lastDraw >= 350) {
      lastDraw = now;
      draw();
    }
  }
  function recent() {
    const count = Math.min(n, ring.length);
    return Array.from({ length: count }, (_, i) => ring[(n - count + i) % ring.length]);
  }
  function stats() {
    const { destruction: d, quality, grade, world, vegetation: v, fx } = ctx;
    const r = ctx.ruin;
    const readStats = (value) => (typeof value?.stats === 'function' ? value.stats() : value?.stats);
    return {
      quality: quality ?? grade?.name,
      grade: grade?.name,
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      memory: { ...info.memory, programs: info.programs?.length, jsBytes: performance.memory?.usedJSHeapSize ?? null },
      terrain: typeof world?.valeStats === 'function' ? world.valeStats() : undefined,
      vegetation: readStats(v),
      destruction: readStats(d) ?? { broken: d?.broken, asleep: d?.asleep },
      fx: readStats(fx) ?? { count: fx?.count },
      physics: r ? {
        path: r.fallback ? 'WebGL' : 'WebGPU',
        broken: r.broken, awake: !r.asleep, step: r.card?.step,
        trees: r.treesDown, entries: window.lab?.time?.entries,
      } : undefined,
      timerAvailable: !!timer,
      disjoints: errors,
      droppedQueries: missed,
    };
  }
  function mount() {
    style = document.createElement('style');
    style.textContent =
      'body:has(#sandbox-travel:not([hidden])) #vale-perf{visibility:hidden}@media(max-height:590px),(max-width:750px){#vale-perf{transform:scale(.8);transform-origin:top left}}';
    document.head.append(style);
    panel = document.createElement('div');
    panel.id = 'vale-perf';
    panel.style.cssText =
      'position:fixed;z-index:25;pointer-events:none;top:110px;left:max(14px,1.6vw);width:min(260px,90vw);padding:11px 13px;box-sizing:border-box;background:#0e2228ea;border:1px solid #d3b57083;border-radius:9px;color:#fce2a1;font:bold 12px/1.35 system-ui,sans-serif;box-shadow:0 4px 16px #080b1836;';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;letter-spacing:1.2px"><span>FRAME TIME</span><span>F3</span></div><canvas width="466" height="88" style="width:100%;height:44px;display:block;margin:6px 0;background:#040e1555"></canvas><pre style="color:#ecf7ef;font:12px/1.43 Consolas,monospace;margin:0"></pre>';
    graph = panel.querySelector('canvas').getContext('2d');
    body = panel.querySelector('pre');
    document.body.append(panel);
  }
  function draw() {
    const rows = recent(),
      a = summary(rows),
      s = stats(),
      d = s.destruction,
      c = graph;
    if (c) {
      const xs = rows.slice(-116);
      c.clearRect(0, 0, 466, 88);
      c.fillStyle = '#557283';
      c.fillRect(0, 54, 466, 2);
      for (let i = 0; i < xs.length; i++) {
        const dt = xs[i].interval ?? 0,
          h = Math.min(88, dt * 2);
        c.fillStyle = dt > 33.4 ? '#fb8178' : dt > 17.5 ? '#f5be6b' : '#7cdec2';
        c.fillRect(466 - 4 * (xs.length - i), 88 - h, 3, h);
      }
    }
    const ms = (v) => (Number.isFinite(v) ? v.toFixed(1) : '—'),
      fmt = (v) => (v == null ? '—' : String(Math.round(v)));
    body.textContent = [
      fmt(a.fps) + ' FPS    p95 ' + ms(a.interval?.p95) + '   p99 ' + ms(a.interval?.p99),
      'CPU ' + ms(a.cpu?.p50) + ' ms    GL ' + ms(a.glMs?.p50) + ' ms',
      'Logic ' + ms(a.simulation?.p50) + '    Submit ' + ms(a.submit?.p50),
      fmt(a.calls?.p50) + ' draws   ' + ms(a.triangles?.p50 / 1e6) + ' M triangles',
      fmt(s.memory.geometries) + ' geometries   ' + fmt(s.memory.textures) + ' textures',
      (s.physics?.path === 'WebGPU' ? 'Broken welds ' : 'Broken ') + fmt(s.physics?.broken ?? d.broken) + '    Moved ' + fmt(d.moving ?? d.awake),
      (s.physics?.path ?? '') + '   Trees down ' + fmt(s.physics?.trees) + '   ' + ms(s.physics?.step) + ' ms',
      (s.quality ?? '').toUpperCase() + '  ' + s.width + ' × ' + s.height + '  ·  ms',
    ].join('\n');
  }
  function refresh() {
    const next = showing || bench || !!recording;
    if (next !== tracking) {
      if (next) enable();
      else {
        if (start) info.autoReset = autoReset;
        start = 0;
        disposeQueries();
      }
      tracking = next;
    }
  }
  function show(v) {
    showing = Boolean(v);
    if (showing && !panel) mount();
    if (panel) panel.hidden = !showing;
    document.body.classList.toggle('vale-perf-visible', showing);
    refresh();
    if (showing) draw();
  }
  const key = (e) => {
    if (e.code === 'F3' && !e.ctrlKey && !e.altKey && !e.metaKey) {
      e.preventDefault();
      if (!e.repeat) show(!showing);
    }
  };
  const visibility = () => {
    last = 0;
  };
  window.addEventListener('keydown', key);
  document.addEventListener('visibilitychange', visibility);
  if (bench) enable();
  if (q.has('perf')) show(true);
  return {
    begin,
    render,
    end,
    stats,
    show,
    reset,
    recent,
    start(tag = 'run') {
      if (recording) throw Error('Performance recording is already running');
      recording = { tag, rows: [], overflow: false };
      refresh();
      recording.before = stats();
    },
    stop(deferSummary = false) {
      if (!recording) return null;
      poll();
      const result = recording;
      recording = null;
      result.after = stats();
      if (!deferSummary) result.summary = summary(result.rows);
      refresh();
      return result;
    },
    // Only used outside the recorded interval. No busy wait or GL fence.
    async settleQueries(timeout = 500) {
      const lastFrame = seq,
        deadline = performance.now() + timeout;
      while (queries.length && queries[0].row.frame <= lastFrame && performance.now() < deadline) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        poll();
      }
    },
    snapshot() {
      return { ...summary(recent()), ...stats() };
    },
    dispose() {
      if (start) info.autoReset = autoReset;
      start = 0;
      window.removeEventListener('keydown', key);
      document.removeEventListener('visibilitychange', visibility);
      show(false);
      panel?.remove();
      style?.remove();
      disposeQueries();
      tracking = false;
    },
  };
}
