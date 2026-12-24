// Read-only measurement for one private LAN guest. This module lives in
// tools and is never bundled into the game. No responses control the phone.
function phoneProbe() {
  // Enables Small Magic's existing counters without forcing touch, mobile
  // quality, or suppressing the real fullscreen request with ?mobtest.
  window.__phonePreview = true;
  const endpoint = new URL('phone-report', location.href);
  let last = performance.now(), previous, frames, loadingMs, playingMs, joinedMs;
  let errors = 0, lost = false, inFlight = false;
  const intervals = [];
  function frame(time) {
    if (!document.hidden && previous && intervals.length < 512) intervals.push(time - previous);
    previous = time;
    requestAnimationFrame(frame);
  }
  function sample(final = false) {
    if (inFlight && !final) return;
    const now = performance.now(), interval = Math.max(1, now - last);
    const lab = window.lab, session = lab?.friends, phone = window.__mobileTest;
    let s;
    try { s = phone?.snapshot(); } catch { errors++; }
    const playing = !!s?.begun, ready = !!lab?.ready, failed = !!document.querySelector('#loading.failed');
    const connected = !!session?.ready, seat = session?.mine;
    const me = session?.spar?.health?.[seat];
    const hidden = document.hidden;
    if (ready) loadingMs ??= Math.round(phone?.readyAt ?? now);
    if (playing) playingMs ??= Math.round(now);
    if (connected) joinedMs ??= Math.round(now);
    const phase = failed ? 'failed' : hidden ? 'hidden' : !ready ? 'loading' : !playing ? 'tap' :
      s.paused ? 'paused' : !connected ? 'joining' : session.blocked ? 'waiting' : 'playing';
    const running = phase === 'playing' && !s.menu;
    const count = frames == null ? null : s?.totalFrames - frames;
    const fps = running && count != null ? Math.round(count * 10000 / interval) / 10 : null;
    frames = running ? s.totalFrames : undefined;
    intervals.sort((a, b) => a - b);
    const report = {
      ms: Math.round(now), phase, loadingMs, playingMs, joinedMs, ready, playing,
      seat, connected, players: session?.players?.length, blocked: session?.blocked,
      mobile: document.documentElement.classList.contains('mobile-device'),
      touch: document.documentElement.classList.contains('touch-mode'),
      device: s?.device, quality: s?.quality, level: s?.level, physics: s?.physics,
      width: innerWidth, height: innerHeight, drawWidth: lab?.renderer?.domElement?.width,
      drawHeight: lab?.renderer?.domElement?.height,
      fps, gameFps: running ? s.fps : null, elapsedMs: Math.round(interval),
      p95Ms: intervals.length ? Math.round(intervals[Math.ceil(intervals.length * .95) - 1]) : null,
      maxMs: intervals.length ? Math.round(intervals[intervals.length - 1]) : null,
      over50: intervals.filter(dt => dt > 50).length,
      spell: s?.spell, casts: s?.casts, book: s?.book, menu: !!s?.menu,
      x: s ? Math.round(s.x) : null, z: s ? Math.round(s.z) : null,
      friendly: session?.spar?.on, guard: me?.guard, hp: me?.hp, ward: me?.ward,
      errors, lost,
    };
    intervals.length = 0;
    last = now;
    inFlight = true;
    fetch(endpoint, {
      method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'origin', keepalive: final,
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(report),
    }).catch(() => {}).finally(() => { inFlight = false; });
  }
  addEventListener('error', () => errors++);
  addEventListener('unhandledrejection', () => errors++);
  addEventListener('webglcontextlost', () => { lost = true; }, true);
  addEventListener('webglcontextrestored', () => { lost = false; }, true);
  document.addEventListener('visibilitychange', () => {
    previous = frames = undefined;
    sample(document.hidden);
  });
  requestAnimationFrame(frame);
  sample();
  setInterval(() => sample(), 2000);
}

export function phonePage(html) {
  return html.replace('</head>', () => '<script>(' + phoneProbe.toString() + ')()</script></head>');
}

const numbers = new Set(('ms loadingMs playingMs joinedMs seat players level width height drawWidth drawHeight ' +
  'fps gameFps elapsedMs p95Ms maxMs over50 casts x z hp ward errors').split(' '));
const flags = new Set('ready playing connected blocked mobile touch book menu friendly guard lost'.split(' '));
const labels = new Set(['phase', 'device', 'quality', 'physics', 'spell']);

// Only accept a bounded vocabulary. Never log user agent, URLs, raw error
// text, names or arbitrary payloads.
export function phoneReceiver(onSample) {
  let last = 0;
  return (req, res) => {
    const fail = code => { req.resume(); res.writeHead(code).end(); };
    if (req.headers['content-type'] !== 'application/json') return fail(415);
    if (!/^\d+$/.test(req.headers['content-length'] ?? '') || Number(req.headers['content-length']) > 2048)
      return fail(413);
    if (Date.now() - last < 200) return fail(429);
    last = Date.now();
    let body = '';
    req.setEncoding('utf8');
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      let data;
      try { data = JSON.parse(body); } catch { return fail(400); }
      if (!Number.isFinite(data?.ms) || typeof data.phase !== 'string') return fail(400);
      const report = { at: new Date().toISOString() };
      for (const [key, value] of Object.entries(data)) {
        if (numbers.has(key) && Number.isFinite(value) && Math.abs(value) <= 1e9 ||
            flags.has(key) && typeof value === 'boolean' ||
            labels.has(key) && typeof value === 'string' && /^[a-z][a-z0-9-]{0,17}$/i.test(value)) {
          report[key] = value;
        }
      }
      if (!report.phase) return fail(400);
      onSample(report);
      res.writeHead(204).end();
    });
  };
}
