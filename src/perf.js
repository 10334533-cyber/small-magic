// What the game costs, shown on the page for whoever asks (F3, or Settings, or ?perf): so that someone whose game
// runs badly can say what it is doing on their machine, which no measuring here can tell. How long the frames are
// (and the worst of them), how long the page's own work on each took, how long the card took where it will say, what
// is asked of it (things drawn, triangles), by which measure of quality and at what size, on which card; and which of
// the three is holding it back: the page's work (CPU), the card (GPU), or nothing (it runs at the screen's own rate).
// Hidden, it measures nothing and costs nothing.
export function createPerf({ renderer, lines = () => [] }) {
  const el = document.createElement('div');
  el.id = 'perf';
  el.style.cssText = 'position:fixed;right:1.2vh;top:24vh;z-index:9;padding:8px 10px;font:12px/1.5 Consolas,Menlo,monospace;color:#d8f0e0;background:rgba(6,8,14,.72);border:1px solid rgba(160,220,190,.35);border-radius:4px;white-space:pre;pointer-events:none;display:none;';
  document.body.appendChild(el);
  const gl = renderer.getContext(), ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const N = 240, gap = new Float32Array(N), work = new Float32Array(N), gpus = [];
  let on = false, n = 0, at = 0, lastFrame = 0, t0 = 0, shown = 0, query = null, calls = 0, tris = 0, least = 1000;
  const pending = [];
  const q = (arr, count, x) => { const s = Array.from(arr.subarray(0, count)).sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(x * s.length))] ?? 0; };
  return {
    get on() { return on; },
    toggle(v = !on) {
      on = Boolean(v); el.style.display = on ? 'block' : 'none'; n = at = 0; lastFrame = 0; least = 1000; gpus.length = 0;
      renderer.info.autoReset = !on;
    },
    /** A frame begins. */
    begin() {
      if (!on) return;
      t0 = performance.now();
      if (lastFrame) { const d = t0 - lastFrame; gap[at] = d; if (d > 2 && d < least) least = d; }
      lastFrame = t0;
      renderer.info.reset();
      if (ext && !query) { query = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, query); }
    },
    /** It has been drawn. */
    end() {
      if (!on) return;
      if (ext && query) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(query); query = null; }
      while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
        const qq = pending.shift(); if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) { gpus.push(gl.getQueryParameter(qq, gl.QUERY_RESULT) / 1e6); if (gpus.length > 120) gpus.shift(); } gl.deleteQuery(qq);
      }
      const now = performance.now();
      work[at] = now - t0; at = (at + 1) % N; n = Math.min(N, n + 1);
      calls = renderer.info.render.calls; tris = renderer.info.render.triangles;
      if (now - shown < 500 || n < 20) return;
      shown = now;
      const frame = q(gap, n, 0.5), worst = q(gap, n, 0.99), cpu = q(work, n, 0.5), gpu = gpus.length ? [...gpus].sort((a, b) => a - b)[gpus.length >> 1] : null;
      // (which holds it back: none, if the frames come at the screen's own rate; the page, if its work fills them; else the card)
      const held = frame <= Math.max(least * 1.2, 9) && frame < 21 ? 'nothing (smooth)' : cpu >= frame * 0.7 ? 'CPU (the page\'s own work)' : 'GPU (the graphics card)';
      const size = { x: renderer.domElement.width, y: renderer.domElement.height };
      el.textContent = [
        `${(1000 / Math.max(frame, 0.1)).toFixed(0)} fps   frame ${frame.toFixed(1)} ms   worst ${worst.toFixed(1)} ms`,
        `cpu ${cpu.toFixed(1)} ms   gpu ${gpu === null ? 'n/a' : gpu.toFixed(1) + ' ms'}`,
        `held back by: ${held}`,
        `drawn: ${calls} calls, ${(tris / 1e6).toFixed(2)} M triangles, ${size.x}x${size.y}`,
        ...lines(),
        'F3 hides this',
      ].join('\n');
    },
  };
}
