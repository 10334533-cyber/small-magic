// The phone sandbox needs the sounds under the player's thumbs first. The
// recordings used later in a spell can also be requested by play() itself.
const opening = {
  fire: 'firetex stove fireball', frost: 'ice iceburn whistle ice2 icescrape gusts',
  wind: 'gusts leaves', growth: 'leaves birds treetops creaks',
  explosion: 'quake slam deep boom', singularity: 'quake grind slam stress deep far tail',
  tornado: 'whistle gusts rush grind', cleave: 'swoosh bladering shing cuthit',
  domain: 'glint boom shing slash surge', smite: 'wardhum shock zap thunder',
  gaze: 'glint thump grind quake stress', gather: 'glint grind quake stress swoosh',
  zenith: 'firetex firewind quake stove', nadir: 'riser wardhum quake rush whistle firewind boom',
  earth: 'dgwhoosh dgrush dgroar dgclap dgcrack dgpunch', vermilion: 'wardzap boom rockbreak',
  chains: 'ncbite nchaul1 nchaul2 nchaul3 ncjingle1 ncjingle2 ncrattle ncsnap ncheavy ncfree',
  lodestar: 'lscharge lstone lsrumble lsbass lsgrowl wardhum rush gale',
  red: 'lscharge lstone lsbass lsgrowl dgpunch',
  purple: 'purpleScore dgrush rockbreak lsgrowl stress lsbass dgwhoosh wardhit dgsub ice3 nbburn',
  rift: 'riftChoir lake gusts splashfar lsgrowl creaks stress grind',
  doom: 'doomword doomyell-0 doomyell-1 doomyell-2 doomyell-3 doomyell-4 doomyell-5 doomyell-6 doomyell-7 doomscream-cry',
};
const primary = 'page leaf click wind grassstep1 grassstep2 slam birds grassy'.split(' ');
const menu = 'page leaf click bubbles balafon wind'.split(' ');
const duel = 'wardup wardhum wardzap wardhit shock zap fireball ice frostbite hit thump swoosh'.split(' ');
const movement = 'deep leaves gusts boom rubble landstep1 landstep2 landstep3'.split(' ');
// Long stereo layers dominate decoded memory. Keep stereo and the full
// context rate on short transients, speech, UI and the mixes above them.
const longLayers = new Set('wind birds grassy treetops creaks stove lake whistle gale gusts drips firetex lsgrowl lstone lsrumble rush stress grind riftChoir'.split(' '));
const bytes = buffer => buffer ? buffer.numberOfChannels * buffer.length * 4 : 0;

export function createSandboxAudio({ ctx, buffers, back, bare, purpleMusic, loadout = [], announcer, budget = 96 * 1024 * 1024 }) {
  const clips = new Map();
  if (announcer) for (const call of announcer) clips.set('announce-' + call, 'voice/announce-' + call + '.ogg');
  for (let i = 1; i <= 5; i++) clips.set('free' + i, 'sfx/step' + i + '.ogg');
  for (const n of ['doomword', ...[1,2,3,5,7,8].map(i => 'doomsay-' + i), ...Array.from({length:8}, (_, i) => 'doomyell-' + i)])
    clips.set(n, 'voice/' + n + '.ogg');
  if (purpleMusic) {
    clips.set('riftChoir', 'music/agnus-dei-x.ogg');
    clips.set('purpleScore', 'music/purple.ogg');
  }
  let known = false;
  const manifest = (async () => {
    if (bare) return;
    try {
      const r = await fetch('audio/manifest.json');
      if (r.ok) for (const name of await r.json()) clips.set(name, 'audio/' + name + '.ogg');
    } catch { /* The game's synthesized effects and free footsteps still work. */ }
  })().then(() => { known = true; });
  const queue = [], pending = new Map(), failed = new Map(), lru = new Map();
  const beds = new Set(['wind', 'birds', 'grassy']);
  let inFlight = 0, count = 0, evictions = 0, decodedBytes = 0, decoder;
  function used(name) {
    const size = lru.get(name);
    if (size) { lru.delete(name); lru.set(name, size); }
  }
  function account(name) {
    const size = bytes(buffers[name]) + bytes(back[name]);
    decodedBytes += size - (lru.get(name) || 0);
    lru.delete(name);
    lru.set(name, size);
    // AudioBufferSourceNodes retain their own references for the lifetime of
    // a playing cue. Evicting a cache entry never stops that cue.
    // Prefer discarding one old, heavy texture over dozens of short UI and
    // footstep clips. If full-rate decoding leaves no room, active beds
    // already have their own source and can leave the cache as a last resort.
    for (const threshold of [1024 * 1024, 0, -1]) {
      if (decodedBytes <= budget) return;
      for (const [key, old] of lru) {
        if (decodedBytes <= budget) return;
        if (old < threshold || (threshold >= 0 && beds.has(key)) || key === name) continue;
        delete buffers[key];
        delete back[key];
        lru.delete(key);
        decodedBytes -= old;
        evictions++;
      }
    }
  }
  async function decode(name) {
    const r = await fetch(clips.get(name));
    if (!r.ok) throw Error('Missing sound');
    let target = ctx;
    if (ctx.sampleRate > 32000 && longLayers.has(name)) {
      if (!decoder) {
        try { decoder = new OfflineAudioContext(2, 1, 32000); }
        catch { decoder = ctx; }
      }
      target = decoder;
    }
    const data = await r.arrayBuffer();
    let b;
    try { b = await target.decodeAudioData(target === ctx ? data : data.slice(0)); }
    catch (e) {
      if (target === ctx) throw e;
      decoder = ctx;
      b = await ctx.decodeAudioData(data);
    }
    buffers[name] = b;
    account(name);
    count++;
    return b;
  }
  async function run(job) {
    inFlight++;
    let b = null;
    try { b = await decode(job.name); }
    catch { failed.set(job.name, Date.now() + 30000); }
    pending.delete(job.name);
    job.done(b);
    inFlight--;
    pump();
  }
  function pump() {
    while (inFlight < 2 && queue.length) {
      queue.sort((a,b) => a.priority - b.priority);
      run(queue.shift());
    }
  }
  // 0 = being played now, 1 = the first audible scene, 2 = current
  // selection, 3 = movement and the rest of the shortcuts.
  function request(name, priority = 0) {
    if (buffers[name]) { used(name); return Promise.resolve(buffers[name]); }
    if (failed.get(name) > Date.now()) return Promise.resolve(null);
    const prev = pending.get(name);
    if (prev) {
      prev.priority = Math.min(prev.priority, priority);
      return prev.promise;
    }
    const job = { name, priority };
    job.promise = new Promise(done => { job.done = done; });
    pending.set(name, job);
    manifest.then(() => {
      if (!clips.has(name)) { pending.delete(name); job.done(null); return; }
      queue.push(job);
      pump();
    });
    return job.promise;
  }
  const prepare = (key, priority = 2) => {
    if (priority === 2) {
      // Rapid switching must not download entire kits the player skipped.
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].priority !== 2) continue;
        const [stale] = queue.splice(i, 1);
        pending.delete(stale.name);
        stale.done(null);
      }
    }
    if (Object.hasOwn(opening, key)) for (const name of opening[key].split(' ')) request(name, priority);
  };
  function prepareWorld() {
    const core = clips.has('grassstep1') ? primary : ['free1', 'free2', 'free3', 'free4', 'free5'];
    const start = Promise.all(core.map(name => request(name, 1)));
    for (const name of movement) request(name, 3);
    for (const surface of ['dirt', 'stone']) {
      for (let i = 1; i <= 2; i++) request(surface + 'step' + i, 3);
    }
    for (const key of loadout) prepare(key, 3);
    return start;
  }
  // The main title has a live Duel scene under it. Don't warm the scene's
  // effects on phones headed to a different page. Keep menu sounds live.
  const ready = manifest.then(() => announcer ? Promise.all(menu.map(name => request(name, 1))) : prepareWorld());
  let duelStarted = false;
  function prepareDuel() {
    if (!announcer || duelStarted) return;
    duelStarted = true;
    for (const line of announcer) request('announce-' + line, 1);
    for (const name of duel) request(name, 3);
    manifest.then(prepareWorld);
  }
  return {
    ready, request, prepare, used, account, beds, prepareDuel,
    get menuOnly() { return !!announcer && !duelStarted; },
    available: name => (!known || clips.has(name)) && !(failed.get(name) > Date.now()),
    stats: () => ({ decoded: count, cached: lru.size, decodedBytes, pending: pending.size, inFlight, evictions, failures: failed.size }),
  };
}

// Keep the gain envelope and stop times live even when a clip is first
// requested by a scheduled cue. If it arrives late, join at the playhead.
// A cancelled charge or expired transient must never restart afterwards.
export function startWhenDecoded(promise, source, ctx, at, from, rate, loop, fit) {
  let stopAt = Infinity, started = false;
  const handle = {
    level: source.level,
    playbackRate: source.playbackRate,
    stop(when = ctx.currentTime) {
      stopAt = when;
      if (started) source.stop(when);
    },
  };
  const finished = () => handle.onended?.();
  promise.then(b => {
    const now = ctx.currentTime;
    if (!b || stopAt <= Math.max(now, at) || ctx.state === 'closed') {
      finished();
      return;
    }
    if (fit) source.playbackRate.value = rate = b.duration / fit;
    const start = typeof from === 'function' ? from(b) : from;
    const offset = loop ? Math.random() * b.duration : start + Math.max(0, now - at) * rate;
    if (offset >= b.duration) { finished(); return; }
    source.buffer = b;
    source.onended = finished;
    source.start(Math.max(at, now), offset);
    started = true;
    if (stopAt !== Infinity) source.stop(stopAt);
  });
  return handle;
}
