// Sound. Every sound here is built from layers at the moment it is wanted, and each layer has a part made in code:
// tones, noise shaped by filters, and the room they are heard in. Over those, where the files are there, go
// recordings (public/audio, cut by tools/sounds.mjs; a game without them still sounds, thinner).
//
// What everything passes through, in order: the world's sounds are mixed, hushed for the instant a blast lands,
// dulled as ears are after one, pressed so that nothing clips, and let out. Two rooms are sent to: the air round
// about (a short wide tail) and the hills (the same sound come back late and dull).
//
// Nothing here is timed by the page's clock. A sound is asked for at a time on the sound card's own clock, so that
// what belongs together lands together whatever the frame rate; and the same code can be run with no sound card at
// all, as fast as it will go, to write down what would have been heard (`offline`, for films of the game).
import { FALL, HEIGHTS } from './blast.js';
import { SHUT } from './hole.js';
import { BOB } from './player.js';
import { SITES } from './structures.js';
import { CITY } from './place.js';
import { DOMAIN_MUSIC } from './music.js';
import { createCosmosSound } from './cosmos-sound.js';

// The rate the sound is made at. A sound card may run at another (44.1 kHz is common, a headset on a call far lower):
// the browser is asked for this one all the same and converts, so it sounds as it was made. If it will not, the
// sound is made at whatever rate it gives: everything written by hand below is written at the context's own rate,
// which a convolver insists on.
const WANTED = 48000;
// the six notes the circles of a blast are written to, lowest circle first
const NOTES = [110.0, 130.81, 146.83, 164.81, 196.0, 220.0];
const RECORDINGS = 'audio/';

export function createSound({ offline = 0, lite = false } = {}) {
  const AC = window.AudioContext ?? window.webkitAudioContext;
  const isLite = !offline && Boolean(lite), latencyHint = isLite ? 'playback' : 'balanced';
  let ctx;
  if (offline) ctx = new OfflineAudioContext(2, Math.ceil(offline * WANTED), WANTED);
  else { try { ctx = new AC({ latencyHint }); } catch { ctx = new AC(); } }
  const RATE = ctx.sampleRate;
  const t = () => ctx.currentTime;
  const R = Math.random;
  const G = (v = 1) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const F = (type, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const O = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; };
  const P = (pan = 0) => { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); return p; };
  const chain = (...nodes) => { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes[nodes.length - 1]; };
  const stats = { sampleRate: RATE, latencyHint: offline ? 'offline' : latencyHint, lite: isLite, active: 0, peak: 0, dropped: 0, created: 0 };
  const MAX_VOICES = isLite ? 40 : 96;
  const freeNodes = (nodes) => { for (let i = 0; i < nodes.length; i++) { try { nodes[i]?.disconnect(); } catch {} } };
  const tracked = new WeakMap();
  const track = (src, cleanup = null) => {
    let rec = tracked.get(src);
    if (!rec) {
      stats.active++; stats.created++;
      if (stats.active > stats.peak) stats.peak = stats.active;
      rec = { list: [] };
      tracked.set(src, rec);
      const prev = src.onended;
      src.onended = () => {
        if (!rec.done) { rec.done = true; stats.active = Math.max(0, stats.active - 1); freeNodes(rec.list); }
        prev?.();
      };
    }
    if (cleanup) rec.list.push(...cleanup);
    return src;
  };
  const roomFor = (urgent = false) => {
    if (urgent || stats.active < MAX_VOICES) return true;
    stats.dropped++;
    return false;
  };
  const paramTarget = new WeakMap();
  const aim = (param, value, k = 0.08, at = t()) => {
    const prev = paramTarget.get(param);
    if (prev !== undefined && Math.abs(prev - value) < 1e-4) return;
    paramTarget.set(param, value);
    param.setTargetAtTime(value, at, k);
  };
  const cueAt = {};
  const rateOk = (k, gap, at) => { if (at - (cueAt[k] ?? -9) < gap) return false; cueAt[k] = at; return true; };
  const env = (param, at, points, curve = false) => {
    paramTarget.delete(param);
    param.cancelScheduledValues(at);
    param.setValueAtTime(points[0][1], at + points[0][0]);
    for (let i = 1; i < points.length; i++) {
      if (curve && points[i][1] > 0 && points[i - 1][1] > 0) param.exponentialRampToValueAtTime(points[i][1], at + points[i][0]);
      else param.linearRampToValueAtTime(points[i][1], at + points[i][0]);
    }
  };

  // ---- what everything passes through
  const mix = G(1), hush = G(1), ears = F('lowpass', 20000, 0.5), pre = G(0.5), press = ctx.createDynamicsCompressor(), soft = ctx.createWaveShaper(), out = G(0.9);
  Object.assign(press.threshold, { value: -6 }); Object.assign(press.knee, { value: 6 }); Object.assign(press.ratio, { value: 8 }); Object.assign(press.attack, { value: 0.003 }); Object.assign(press.release, { value: 0.3 });
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(((i - 1024) / 1024) * 1.5) / Math.tanh(1.5));
  soft.oversample = isLite ? 'none' : '2x';
  chain(mix, hush, ears, pre, press, soft, out, ctx.destination);
  // (the ringing of ears is not dulled with the rest: it is inside the head)
  const ringing = G(1); ringing.connect(pre);
  // (what tells you a spell has landed is inside the head too, and louder things do not press it down; the world
  // steps back for the moment of it: `duck`)
  // (it has a squeeze of its own, so that its parts together never go over; and with the world stepped back, the two never do)
  const head = G(1), headPress = ctx.createDynamicsCompressor(), headSoft = ctx.createWaveShaper();
  Object.assign(headPress.threshold, { value: -10 }); Object.assign(headPress.knee, { value: 4 }); Object.assign(headPress.ratio, { value: 10 }); Object.assign(headPress.attack, { value: 0.002 }); Object.assign(headPress.release, { value: 0.15 });
  headSoft.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(((i - 1024) / 1024) * 1.5) / Math.tanh(1.5));
  const headOut = G(0.6);
  chain(head, headPress, headSoft, headOut, ctx.destination);
  // (a menu's sounds are nobody's and nowhere: they are heard as they are, whatever the world is doing)
  const ui = G(1); ui.connect(ctx.destination);
  const duck = (at, to, lasts) => {
    paramTarget.delete(hush.gain);
    if (hush.gain.cancelAndHoldAtTime) hush.gain.cancelAndHoldAtTime(at);
    else { const cur = hush.gain.value; hush.gain.cancelScheduledValues(at); hush.gain.setValueAtTime(cur, at); }
    hush.gain.linearRampToValueAtTime(to, at + 0.012);
    hush.gain.setValueAtTime(to, at + lasts * 0.55);
    hush.gain.linearRampToValueAtTime(1, at + lasts);
  };
  // (what is always there, wind and the like, steps back for what is loud)
  // (`bedsHall`: where Carmilla's hush draws the place's air down, apart from the spells, which set `beds` itself)
  const beds = G(1), bedsHush = G(1), bedsHall = G(1); chain(beds, bedsHush, bedsHall, mix);

  const makeDelayRoom = (input, dest, { wet, delays, damp, fb }) => {
    const sum = G(wet); sum.connect(dest);
    const pans = [-0.75, 0, 0.75];
    for (let i = 0; i < delays.length; i++) {
      const d = ctx.createDelay(0.25), lp = F('lowpass', damp, 0.5), fbg = G(fb), p = P(pans[i % pans.length]);
      d.delayTime.value = delays[i];
      chain(input, d, lp, p, sum);
      chain(lp, fbg, d);
    }
  };
  const roomIn = G(1);
  if (isLite) {
    makeDelayRoom(roomIn, mix, { wet: 0.28, delays: [0.029, 0.047, 0.071], damp: 2200, fb: 0.52 });
  } else {
    const room = ctx.createConvolver(), n = Math.floor(RATE * 2.2), b = ctx.createBuffer(2, n, RATE);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) { const s = i / RATE; lp += (0.03 + 0.55 * Math.exp(-s * 1.6)) * (R() * 2 - 1 - lp); d[i] = lp * Math.exp(-s * 2.1) * Math.min(1, s / 0.01); }
      for (let k = 0; k < 7; k++) { const at = Math.floor(RATE * (0.018 + 0.14 * R())); d[at] += (R() < 0.5 ? -1 : 1) * (0.9 - 0.08 * k); }
    }
    room.buffer = b;
    chain(roomIn, room, G(0.8), mix);
  }
  const hillsIn = G(1), far = ctx.createDelay(2), farLow = F('lowpass', 1250, 0.5);
  far.delayTime.value = 0.71;
  chain(hillsIn, far, farLow, G(0.85), mix); chain(farLow, G(0.34), far);

  const noises = {};
  for (const kind of ['white', 'pink', 'brown']) {
    const n = Math.floor(RATE * (isLite ? 1.5 : 3)), b = ctx.createBuffer(2, n, RATE);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < n; i++) {
        const w = R() * 2 - 1;
        if (kind === 'white') d[i] = w;
        else if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.24; }
        else { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
      }
    }
    noises[kind] = b;
  }
  const noise = (kind, at, until) => { const s = ctx.createBufferSource(); s.buffer = noises[kind]; s.loop = true; s.start(at, R() * (isLite ? 1.2 : 2.5)); if (until) { s.stop(until); track(s); } return s; };
  const grain = ctx.createBuffer(1, Math.floor(RATE * 0.04), RATE);
  { const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.exp(-i / (RATE * 0.006)); }
  const waver = (node, at, until, rates, depth) => {
    const out = [];
    for (const r of rates) {
      const l = O('sine', r * (0.9 + 0.2 * R())), g = G(depth / rates.length);
      chain(l, g, node.gain); l.start(at);
      if (until) { l.stop(until); track(l, [l, g]); }
      out.push(l);
    }
    return out;
  };
  const send = (node, { air = 0, hills = 0, to = mix } = {}, trash = null) => {
    node.connect(to);
    if (air) { const g = G(air); chain(node, g, roomIn); trash?.push(g); }
    if (hills) { const g = G(hills); chain(node, g, hillsIn); trash?.push(g); }
    return node;
  };

  // ---- recordings
  const buffers = {};
  let loaded = false;
  const ready = (async () => {
    let names = [];
    // (?bare: as a copy of the repo sounds, with no recordings)
    if (!new URLSearchParams(location.search).has('bare')) try { const r = await fetch(`${RECORDINGS}manifest.json`); if (r.ok) names = await r.json(); } catch { /* none: all of it is made here */ }
    await Promise.all(names.map(async (name) => {
      try { const r = await fetch(`${RECORDINGS}${name}.ogg`); if (r.ok) buffers[name] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch { /* that one is done without */ }
    }));
    await Promise.all([1, 2, 3, 4, 5].map(async (i) => { try { const r = await fetch(`sfx/step${i}.ogg`); if (r.ok) buffers[`free${i}`] = await ctx.decodeAudioData(await r.arrayBuffer()); } catch { /* none */ } }));
    // (turned round now, not in the middle of a spell)
    // (said once, where an agent or a person looking will see it; not an error)
    if (!names.length) console.info('Sound: playing with no recordings, only what is made in code. MISSING_ASSETS.md in the repo says what the published game adds and how to get it: node tools/sounds.mjs fetch');
    for (const name of ['slam', 'deep', 'boom', 'far', 'tail']) turned(name);
    loaded = true;
    bedsBegin();
  })();
  const back = {};
  /** A recording turned round, so that it swells to where it began. */
  const turned = (name) => {
    const b = buffers[name];
    if (!b) return null;
    if (!back[name]) { const r = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate); for (let c = 0; c < b.numberOfChannels; c++) r.getChannelData(c).set(Float32Array.from(b.getChannelData(c)).reverse()); back[name] = r; }
    return back[name];
  };
  function play(name, { at = t(), gain = 1, rate = 1, pan = 0, low = 0, air = 0, hills = 0, to = mix, loop = false, fadeIn = 0, shape = null, rev = false, from = 0, bend = null, high = 0 } = {}) {
    const b = rev ? turned(name) : buffers[name];
    if (!b) return null;
    if (!loop && !roomFor(to === head || to === ui)) return null;
    const s = ctx.createBufferSource(), g = G(gain), p = P(pan), trash = loop ? null : [s, g, p];
    s.buffer = b; s.playbackRate.value = rate; s.loop = loop;
    if (fadeIn) env(g.gain, at, [[0, 0], [fadeIn, gain]]);
    if (shape) env(g.gain, at, shape.map(([sec, v]) => [sec, Math.max(v * gain, 0.0001)]), true);
    let cut = s;
    if (low) { const fl = F('lowpass', low, 0.5); cut.connect(fl); cut = fl; trash?.push(fl); }
    if (high) { const fh = F('highpass', high, 0.5); cut.connect(fh); cut = fh; trash?.push(fh); }
    send(chain(cut, g, p), { air, hills, to }, trash);
    if (bend) env(s.playbackRate, at, [[0, rate], [bend[1], rate / bend[0]]], true);
    s.start(at, loop ? R() * b.duration : from);
    s.level = g;
    if (!loop) track(s, trash);
    return s;
  }

  // ---- who hears
  const eye = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
  /** How a place is heard from where they stand: how far, how much to one side, and how near (1 beside them, 0 far off). */
  function hear(p) {
    const dx = p.x - eye.x, dz = p.z - eye.z, d = Math.hypot(dx, dz);
    return { d, pan: d > 0.5 ? ((dx * eye.rx + dz * eye.rz) / d) * Math.min(1, d / 8) : 0, near: Math.max(0, 1 - d / 110) };
  }

  // ---- what is always there: wind over open ground
  function bedsBegin() {
    const at = t(), low = F('lowpass', 420, 0.6), g = G(0.04);
    chain(noise('pink', at), low, g, beds);
    const l = O('sine', 0.07); chain(l, G(170), low.frequency); l.start(at);
    waver(g, at, undefined, [0.11, 0.23], 0.03);
    play('wind', { at, gain: 0.45, loop: true, to: beds, fadeIn: 2 });
  }

  // ---- the blast
  // While it is gathered: a low drone that climbs and opens and begins to shake and tear, the ground under it, a beat
  // that quickens, tones and hiss climbing, air drawn in, light gathering high up, and a stroke of magic as each
  // circle is written. As it falls: all of that snatched away, one falling line, the
  // circles ringing as the spark passes them. Then nothing at all, for as long as the picture is ink. Then the blast.
  let gathering = null;
  const shaperCurves = new Map();
  const shaper = (hard) => {
    const w = ctx.createWaveShaper();
    let c = shaperCurves.get(hard);
    if (!c) { c = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh(((i - 512) / 512) * hard)); shaperCurves.set(hard, c); }
    w.curve = c;
    return w;
  };
  /** A level that rises and falls with no edge to it: nothing at `at`, `peak` part-way, nothing again `lasts` later. */
  const swell = (param, at, lasts, peak, lean = 1) => param.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, i) => peak * Math.sin(Math.PI * (i / 47) ** lean) ** 2), at, lasts);
  /** A circle written: a swish of air drawn round in a ring, with a thin high note sliding up inside it and glints after. Nothing is struck. Each is bigger than the last. */
  function seal(i, at, scale = 1, plain = false) {
    const f = NOTES[i], k = 1 + 0.12 * i, lasts = 0.6 + 0.05 * i, big = (0.28 + 0.13 * i) * scale, side = i % 2 ? 1 : -1, bus = G(big), pan = P(0);
    // (it goes round: from one side across to the other)
    env(pan.pan, at, [[0, -0.75 * side], [lasts, 0.75 * side]]);
    send(chain(bus, pan), { air: 0.6 });
    // the swish: its pitch goes up and comes down as it passes, and it is doubled against itself a hair late, which is
    // what makes air sound swept and not merely blown
    const band = F('bandpass', 500 * k, 1.1), e = G(0), late = ctx.createDelay(0.02);
    env(band.frequency, at, [[0, 500 * k], [lasts * 0.55, 3800 * k], [lasts, 1500 * k]], true);
    env(late.delayTime, at, [[0, 0.006], [lasts * 0.6, 0.0012], [lasts, 0.004]]);
    swell(e.gain, at, lasts, 0.9, 0.8);
    chain(noise('white', at, at + lasts + 0.05), band, e, bus); chain(band, late, e);
    // the breath on top of it
    const airE = G(0);
    swell(airE.gain, at + 0.04, lasts, 0.3, 0.7);
    chain(noise('white', at, at + lasts + 0.1), F('highpass', 6000), airE, bus);
    // a note inside it, high and thin, sliding up: what makes it magic and not wind
    if (!plain) {
    const toneE = G(0);
    swell(toneE.gain, at, lasts * 1.5, 0.07, 0.6);
    for (const ratio of [8, 12.02, 16, 24.05]) { const o = O('sine', f * ratio); env(o.detune, at, [[0, -250], [lasts * 1.5, 150]]); chain(o, toneE); o.start(at); o.stop(at + lasts * 1.5 + 0.02); }
    chain(toneE, bus); chain(toneE, G(1.5), roomIn);
    // glints, climbing, scattered to either side
    for (let g = 0; g < 9; g++) {
      const when = at + lasts * (0.25 + 0.1 * g) + 0.02 * R(), o = O('sine', f * (16 + 3 * g)), pe = G(0);
      env(pe.gain, when, [[0, 0.0001], [0.004, 0.05 * big], [0.08, 0.0001]], true);
      send(chain(o, pe, P(R() * 1.6 - 0.8)), { air: 0.9 }); o.start(when); o.stop(when + 0.09);
    }
    }
    // and under it a swell too low to have an edge
    const lo = O('sine', 52), loE = G(0);
    env(lo.frequency, at, [[0, 52], [lasts, 74]], true); swell(loE.gain, at, lasts * 1.2, 0.25, 0.9);
    chain(lo, loE, bus); lo.start(at); lo.stop(at + lasts * 1.2 + 0.02);
  }
  /** One beat of what quickens under it. */
  function pulse(when, c, to) {
    const o = O('sine', 78), e = G(0);
    env(o.frequency, when, [[0, 78], [0.12, 38]], true); env(e.gain, when, [[0, 0.0001], [0.005, 0.1 + 1.15 * c], [0.16, 0.0001]], true);
    chain(o, e, to); o.start(when); o.stop(when + 0.18);
  }
  function begin() {
    if (gathering) stop(gathering, 0.05);
    const at = t(), bus = G(0), low = F('lowpass', 90, 2.5), shake = G(1), lfo = O('sine', 2.5), depth = G(0), stuff = [];
    const oscs = [['sawtooth', 41.2, 0.5], ['sawtooth', 41.5, 0.5], ['square', 82.1, 0.2], ['sine', 41.2, 0.9], ['sawtooth', 61.7, 0.22]].map(([type, f, level]) => { const o = O(type, f); chain(o, G(level), low); o.start(at); return o; });
    // (the drone is pushed harder and harder into something that tears it)
    const droneG = G(0.03), push = G(1);
    chain(low, shake, push, shaper(2), droneG, bus); chain(lfo, depth, shake.gain); lfo.start(at);
    // tones that climb two octaves while it gathers, and a hiss that climbs with them
    const riseF = F('bandpass', 300, 1.2), riseG = G(0);
    const rise = [[110, 0.5], [110.7, 0.5], [165.3, 0.3], [220.4, 0.25]].map(([f, level]) => { const o = O('sawtooth', f); chain(o, G(level), riseF); o.start(at); return o; });
    chain(riseF, riseG, bus);
    const whineG = G(0), whine = [['sine', 520, 0.6], ['sawtooth', 523, 0.1], ['sine', 782, 0.3]].map(([type, f, level]) => { const o = O(type, f); chain(o, G(level), whineG); o.start(at); return o; });
    chain(whineG, bus); chain(whineG, G(0.6), roomIn);
    const roarF = F('lowpass', 200, 0.7), roarG = G(0), roar = noise('pink', at);
    chain(roar, roarF, roarG, bus);
    const hissF = F('highpass', 1200), hissG = G(0), hiss = noise('white', at);
    chain(hiss, hissF, hissG, bus);
    const air = noise('pink', at), band = F('bandpass', 250, 0.9), airG = G(0);
    chain(air, band, airG, bus);
    // the ground under it
    const quakeG = G(0), quake = play('quake', { at, loop: true, low: 240, to: quakeG });
    quakeG.connect(bus);
    const high = G(0);
    for (const ratio of [1, 1.26, 1.5, 1.89, 2.52]) {
      const o = O('sine', 1568 * ratio * (1 + (R() - 0.5) * 0.01)), g = G(0.2), l = O('sine', 0.7 + 2.3 * R());
      chain(l, G(0.2), g.gain); chain(o, g, high); o.start(at); l.start(at); stuff.push(o, l);
    }
    chain(high, bus); chain(high, G(1.6), roomIn);
    send(bus, { air: 0.3 });
    bus.gain.setTargetAtTime(0.9, at, 0.08);
    gathering = { whine, whineG, roarF, roarG, bus, low, lfo, depth, band, airG, high, oscs, drone: shake, droneG, push, rise, riseF, riseG, hissF, hissG, quakeG, beat: at + 0.3, stuff: [...oscs, ...rise, ...whine, roar, lfo, air, hiss, ...(quake ? [quake] : []), ...stuff], written: 0 };
  }
  function stop(v, over) { const at = t(); v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, over / 3); for (const s of v.stuff) s.stop(at + over * 2 + 0.05); }
  function charge(c) {
    const v = gathering, at = t(), k = 0.06;
    for (const o of v.oscs) o.detune.setTargetAtTime(1200 * c ** 1.6, at, k);
    v.low.frequency.setTargetAtTime(90 + 2600 * c * c, at, k); v.droneG.gain.setTargetAtTime(0.03 + 0.44 * c ** 1.6, at, k); v.push.gain.setTargetAtTime(1 + 3 * c, at, k);
    v.lfo.frequency.setTargetAtTime(2.5 + 15 * c * c, at, k); v.depth.gain.setTargetAtTime(0.5 * c, at, k);
    for (const o of v.rise) o.detune.setTargetAtTime(2400 * c ** 1.5, at, k);
    v.riseF.frequency.setTargetAtTime(300 + 3400 * c ** 1.5, at, k); v.riseG.gain.setTargetAtTime(0.26 * c * c, at, k);
    v.hissF.frequency.setTargetAtTime(1200 + 5200 * c, at, k); v.hissG.gain.setTargetAtTime(0.13 * c ** 3, at, k);
    v.band.frequency.setTargetAtTime(250 + 3200 * c ** 1.5, at, k); v.airG.gain.setTargetAtTime(0.6 * c * c, at, k);
    v.quakeG.gain.setTargetAtTime(1.4 * c ** 2, at, k);
    for (const o of v.whine) o.detune.setTargetAtTime(3600 * c ** 1.3, at, k);
    v.whineG.gain.setTargetAtTime(0.11 * c ** 3, at, k);
    v.roarF.frequency.setTargetAtTime(200 + 5200 * c * c, at, k); v.roarG.gain.setTargetAtTime(0.6 * c * c, at, k);
    // (and in the last of it, all of it surges)
    v.bus.gain.setTargetAtTime(0.9 * (1 + 0.45 * c ** 8), at, k); pre.gain.setTargetAtTime(0.5 + 0.22 * c ** 6, at, k);
    v.high.gain.setTargetAtTime(0.08 * c, at, k);
    // (a beat under it, twice a second at first, a roll of fifteen a second when it is full)
    while (v.beat <= at + 0.03) { pulse(Math.max(v.beat, at), c, v.bus); v.beat += Math.max(0.065, 0.5 - 0.45 * c); }
    // (each circle is struck as it begins to be written: blast.js writes them by the same rule)
    while (v.written < NOTES.length && c * (HEIGHTS.length + 0.7) - v.written > 0.05) seal(v.written++, at);
    beds.gain.setTargetAtTime(1 - 0.85 * c, at, 0.2);
  }
  function cancel() {
    const v = gathering, at = t();
    if (!v) return;
    for (const o of v.oscs) o.detune.setTargetAtTime(-700, at, 0.15);
    stop(v, 0.4); gathering = null;
    pre.gain.setTargetAtTime(0.5, at, 0.1);
    beds.gain.setTargetAtTime(1, at, 0.6);
  }
  function fall() {
    const v = gathering, at = t();
    if (v) {
      v.drone.gain.cancelScheduledValues(at); v.drone.gain.setTargetAtTime(0, at, 0.012); v.depth.gain.setTargetAtTime(0, at, 0.01); v.high.gain.setTargetAtTime(0, at, 0.02);
      v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0.9, at, 0.02); pre.gain.setTargetAtTime(0.5, at, 0.02); v.whineG.gain.setTargetAtTime(0, at, 0.015); v.roarG.gain.setTargetAtTime(0, at, 0.015);
      v.riseG.gain.setTargetAtTime(0, at, 0.015); v.quakeG.gain.setTargetAtTime(0, at, 0.02); v.hissG.gain.setTargetAtTime(0.3, at, 0.03);
      v.airG.gain.setTargetAtTime(0.95, at, 0.03); v.band.frequency.cancelScheduledValues(at); v.band.frequency.setTargetAtTime(7500, at, 0.09);
      for (const s of v.stuff) s.stop(at + FALL + 0.05);
      gathering = null;
    }
    // the spark coming down
    const zip = G(0); send(zip, { air: 0.4 });
    for (const [type, octave, level] of [['sine', 1, 0.2], ['triangle', 0.5, 0.1]]) { const o = O(type, 5200 * octave); env(o.frequency, at, [[0, 5200 * octave], [FALL, 230 * octave]], true); chain(o, G(level), zip); o.start(at); o.stop(at + FALL + 0.02); }
    env(zip.gain, at, [[0, 0.5], [FALL, 1.3], [FALL + 0.015, 0]]);
    // each circle rings like glass as it is passed, the highest first
    const top = HEIGHTS[HEIGHTS.length - 1];
    HEIGHTS.forEach((h, i) => {
      const when = at + (1 - h / top) * FALL, e = G(0);
      env(e.gain, when, [[0, 0.0001], [0.003, 0.2], [0.13, 0.0001]], true);
      for (const ratio of [4, 11.04]) { const o = O('sine', NOTES[i] * ratio); chain(o, e); o.start(when); o.stop(when + 0.15); }
      send(chain(e, P(i % 2 ? -0.3 : 0.3)), { air: 0.6 });
    });
  }
  function impact(place) {
    const at = t(), { d, pan, near } = hear(place), level = 0.3 + 0.7 * near;
    // (it is seen before it is heard, by as long as sound takes to come: and until it comes there is nothing)
    const tb = at + 0.14 + Math.min(d / 343, 0.2), recorded = Boolean(buffers.boom);
    env(hush.gain, at, [[0, 1], [0.006, 0], [tb - at - 0.004, 0], [tb - at, 1]]);
    // ears: open for the crack, then dulled, and a long while clearing; and they ring
    const dull = 20000 * (2000 / 20000) ** Math.min(1, near * 1.1);
    env(ears.frequency, tb, [[0, 20000], [0.1, 20000], [0.45, dull], [1.2, dull], [5, 20000]], true);
    const ring = G(0);
    for (const f of [5900, 6035]) { const o = O('sine', f); chain(o, ring); o.start(tb); o.stop(tb + 6.6); }
    env(ring.gain, tb, [[0, 0.0001], [0.4, 0.022 * near * near + 0.0001], [6.5, 0.0001]], true);
    ring.connect(ringing);
    env(beds.gain, tb, [[0, 0.08], [2.5, 0.08], [10, 1]]);

    // everything of the blast's body goes through this: its low end lifted
    const body = G(1), shelf = F('lowshelf', 130);
    shelf.gain.value = 10; chain(body, shelf, mix);
    // (for its first seconds everything is pushed past what the press will pass cleanly: as loud things are when they are too loud)
    env(pre.gain, tb, [[0, 0.5], [0.004, 0.95], [1.4, 0.95], [5.5, 0.5]]);
    // the crack: twice, a breath apart
    for (const [after, lasts, cut, amount] of [[0, 0.11, 1200, 1], [0.045, 0.17, 700, 0.6]]) {
      const e = G(0);
      env(e.gain, tb + after, [[0, amount * level], [lasts, 0.0001]], true);
      send(chain(noise('white', tb + after, tb + after + lasts + 0.02), F('highpass', cut), e, P(pan * 0.6)), { air: 0.35, hills: 0.6 });
    }
    // the body, made here: a roar of noise that closes down as it dies
    {
      const low = F('lowpass', 4200, 0.6), e = G(0);
      env(low.frequency, tb, [[0, 4200], [1.5, 170]], true); env(e.gain, tb, [[0, (recorded ? 0.5 : 1.15) * level], [3.6, 0.0001]], true);
      send(chain(noise('pink', tb, tb + 3.7), low, e), { air: 0.3, hills: 0.7, to: body });
    }
    // under it: a note that drops out of hearing, pushed hard enough to be heard on small speakers too; and a thump
    {
      const o = O('sine', 86), e = G(0);
      env(o.frequency, tb, [[0, 86], [0.5, 30]], true); env(e.gain, tb, [[0, 0.0001], [0.008, 1.5], [6, 0.0001]], true);
      chain(o, e, shaper(2.6), G(1.0 * level), mix); o.start(tb); o.stop(tb + 6.1);
      // (a second, lower and slower, that is felt more than heard)
      const o2 = O('sine', 52), e2 = G(0);
      env(o2.frequency, tb, [[0, 52], [1.4, 24]], true); env(e2.gain, tb, [[0, 0.0001], [0.02, 1.3], [7.5, 0.0001]], true);
      chain(o2, e2, shaper(2.2), G(0.9 * level), mix); o2.start(tb); o2.stop(tb + 7.6);
      const th = O('triangle', 140), te = G(0);
      env(th.frequency, tb, [[0, 140], [0.18, 48]], true); env(te.gain, tb, [[0, 1.0 * level], [0.36, 0.0001]], true);
      chain(th, te, mix); th.start(tb); th.stop(tb + 0.4);
      // (and a growl an octave up from the floor, shuddering, for speakers that have no floor)
      const growl = F('lowpass', 210, 1), ge = G(0), gw = G(1);
      waver(gw, tb, tb + 2.6, [11, 7.3], 0.9);
      env(ge.gain, tb, [[0, 0.0001], [0.01, 0.6 * level], [2.5, 0.0001]], true);
      for (const f of [55, 55.7, 82.4]) { const g = O('sawtooth', f); chain(g, growl); g.start(tb); g.stop(tb + 2.6); }
      chain(growl, gw, ge, mix);
    }
    // the ground going on shaking, and the fire's own roar: neither of them steady
    {
      const wob = G(1), e = G(0);
      waver(wob, tb, tb + 8.2, [2.7, 4.3, 0.8], 0.6);
      env(e.gain, tb, [[0, 0.0001], [0.1, 1.0 * level], [2.5, 0.42 * level], [5, 0.12 * level], [7.9, 0.012 * level], [8.15, 0.0001]], true);
      chain(noise('brown', tb, tb + 8.2), F('lowpass', 150, 0.7), wob, e, mix);
      const wob2 = G(1), e2 = G(0);
      waver(wob2, tb, tb + 6.2, [5.3, 0.9, 8.1], 0.55);
      env(e2.gain, tb, [[0, 0.0001], [0.25, 0.4 * level], [2.5, 0.06 * level], [6, 0.0001]], true);
      send(chain(noise('pink', tb, tb + 6.2), F('bandpass', 340, 0.6), wob2, e2, P(pan * 0.5)), { air: 0.3 });
    }
    // recordings over all that: the blast close, its weight, what rolls on, the fire, and the hills' answer
    play('boom', { at: tb, gain: 1.0 * level, rate: 0.8, pan: pan * 0.4, air: 0.35, hills: 0.5, to: body });
    play('deep', { at: tb, gain: 1.0 * level, rate: 0.66, to: body });
    play('dark', { at: tb, gain: 0.9 * level, rate: 0.7, to: body });
    play('slam', { at: tb, gain: 0.9 * level, rate: 0.5, air: 0.3, to: body });
    play('tail', { at: tb + 0.06, gain: 0.5 * level, rate: 0.78, air: 0.3, to: body, shape: [[0, 1], [2, 0.8], [5, 0.4], [9, 0.1], [15, 0.003]] });
    play('quake', { at: tb, gain: 1.2 * level, rate: 0.85, low: 260, shape: [[0, 1], [2, 0.8], [5, 0.4], [9, 0.06], [11.5, 0.001]] });
    // (it rolls: once more, lower, and once more again, as thunder does going away)
    play('deep', { at: tb + 1.15, gain: 0.75 * level, rate: 0.5, to: body, air: 0.3 });
    play('boom', { at: tb + 2.2, gain: 0.55 * level, rate: 0.55, low: 900, pan: -pan * 0.4, to: body, air: 0.4 });
    play('dark', { at: tb + 3.3, gain: 0.45 * level, rate: 0.55, low: 600, pan: pan * 0.4, to: body, air: 0.4 });
    play('fireball', { at: tb + 0.05, gain: 0.4 * level, pan: pan * 0.5, air: 0.2, shape: [[0, 1], [1.5, 0.4], [5, 0.07], [9.5, 0.002]] });
    play('far', { at: tb + 0.9, gain: 0.42 * level, rate: 0.9, low: 1500, pan: -pan * 0.5, shape: [[0, 1], [3, 0.5], [7, 0.02]] });
    if (roomFor(false)) {
      const eb = F('bandpass', 3600, 1.2), ep = P(pan * 0.5), etrash = [eb, ep];
      send(chain(eb, ep), { air: 0.2 }, etrash);
      let lastAt = -1, lastEmber = null;
      for (let k = 0, cnt = isLite ? 14 : 36; k < cnt; k++) {
        const s = ctx.createBufferSource(), when = tb + 0.5 + 9.5 * R() ** 1.7, eg = G((0.05 + 0.2 * R()) * near);
        s.buffer = grain; s.playbackRate.value = 0.5 + 1.6 * R();
        chain(s, eg, eb);
        track(s, [s, eg]);
        s.start(when);
        if (when > lastAt) { lastAt = when; lastEmber = s; }
      }
      if (lastEmber) track(lastEmber, etrash); else freeNodes(etrash);
    }
  }
  /** The ring of air from it reaching them. */
  function gust(power, pan) {
    const at = t(), band = F('bandpass', 260, 0.8), e = G(0), p = P(pan * 0.8);
    env(band.frequency, at, [[0, 260], [0.25, 1500], [1.1, 380]], true); env(e.gain, at, [[0, 0.0001], [0.18, 0.75 * power + 0.0001], [1.6, 0.0001]], true);
    env(p.pan, at, [[0, pan * 0.8], [1.2, -pan * 0.6]]);
    send(chain(noise('pink', at, at + 1.7), band, e, p), { air: 0.25 });
    const b = G(0);
    env(b.gain, at, [[0, 0.0001], [0.08, 1.4 * power + 0.0001], [1.1, 0.0001]], true);
    chain(noise('brown', at, at + 1.2), F('lowpass', 140), b, mix);
  }
  /** What it broke coming down: `amount` 0 to 1. */
  function debris(amount, pan) {
    const at = t(), recorded = Boolean(buffers.rubble);
    play('bricks', { at, gain: 0.7 * amount, pan: pan * 0.6, air: 0.25 });
    play('rubble', { at: at + 0.25, gain: 0.8 * amount, rate: 0.9, pan: pan * 0.7, air: 0.25 });
    play('dust', { at: at + 1.3, gain: 0.7 * amount, pan: pan * 0.5, air: 0.2 });
    play('rubble', { at: at + 1.9, gain: 0.4 * amount, rate: 0.75, pan: pan * 0.4, air: 0.3 });
    if (roomFor(false)) {
      const lp = F('lowpass', 650), dp = P(pan), dtrash = [lp, dp];
      send(chain(lp, dp), { air: 0.2 }, dtrash);
      let lastAt = -1, lastSrc = null;
      for (let k = 0, n = Math.round(isLite ? 4 + 8 * amount : 8 + 20 * amount); k < n; k++) {
        const when = at + 3.2 * R() ** 1.4, lasts = 0.07 + 0.25 * R(), e = G(0), s = noise('brown', when, when + lasts + 0.02);
        env(e.gain, when, [[0, (0.15 + 0.5 * R()) * amount * (recorded ? 0.35 : 1)], [lasts, 0.0001]], true);
        chain(s, e, lp);
        track(s, [s, e]);
        if (when + lasts > lastAt) { lastAt = when + lasts; lastSrc = s; }
      }
      if (lastSrc) track(lastSrc, dtrash); else freeNodes(dtrash);
    }
  }

  // ---- the singularity
  // Open: a tear, and a note that drops to the floor. Held: two low notes a hair apart, beating; a pitch that falls and
  // falls and never arrives; air drawn round and in, in sweeps; a slow heart; the ground; and the world itself gone
  // dull and far, as if its sound were being taken too. If it has hold of a building: timber groaning, stone grinding.
  // Shut: all of that faster and lower and louder, a breath drawn in to nothing. Then nothing. Then the ring.
  // (Its own sounds go round what dulls the world: it is the one thing heard clearly.)
  let pit = null;
  /** The last `seconds` of a recording played backwards at `rate`: it swells and stops dead `seconds` after `at`. */
  const intake = (name, at, seconds, o) => { const b = buffers[name]; return b ? play(name, { ...o, rev: true, at, from: Math.max(0, b.duration - seconds * (o.rate ?? 1)) }) : null; };
  /** Something very heavy landing, made of noise (and never of a note that slides, which sounds like a machine). */
  function thud(at, level, lasts, to) {
    const low = F('lowpass', 260, 0.8), e = G(0), sh = shaper(3), s = noise('brown', at, at + lasts + 0.05);
    env(low.frequency, at, [[0, 260], [lasts * 0.6, 55]], true); env(e.gain, at, [[0, 0.0001], [0.006, level], [lasts, 0.0001]], true);
    chain(s, low, e, sh, to);
    track(s, [s, low, e, sh]);
  }
  function pitOpen(place) {
    if (pit) pitShut(pit);
    const at = t(), { pan, near } = hear(place), level = 0.45 + 0.55 * near;
    // everything of it is pushed through something that tears it, and its low end lifted; and all of it growls: its level
    // is shaken some forty times a second, never quite evenly
    const bus = G(0), rough = G(1), post = G(0.15), shelf = F('lowshelf', 110), clear = G(level);
    shelf.gain.value = 7;
    // (how loud it is, is set after the tearing: before it, more level only tears it more)
    chain(bus, rough, G(0.75), shaper(3), post, shelf, clear, P(pan * 0.4), pre); chain(clear, G(0.4), roomIn);
    env(bus.gain, at, [[0, 0], [0.6, 1]]);
    const growl = O('sine', 39), growlDepth = G(0), drift = O('sine', 0.23);
    chain(growl, growlDepth, rough.gain); chain(drift, G(7), growl.frequency); growl.start(at); drift.start(at);
    // two notes at the floor of hearing a hair apart, one in each ear, and rough tones over them that do not agree
    const droneG = G(0), low = F('lowpass', 140, 1.2);
    const drone = [[31, 1, -0.8], [31.6, 1, 0.8], [62.3, 0.4, 0], [93.4, 0.25, 0], [43.8, 0.3, 0]].map(([f, lv, side]) => { const o = O(side ? 'sine' : 'sawtooth', f); chain(o, G(lv), side ? P(side) : low); if (side) o.connect(droneG); o.start(at); return o; });
    low.connect(droneG); droneG.connect(bus);
    // (and none of it holds its pitch: it sags and recovers, slowly)
    const sag = O('sine', 0.17), sagDepth = G(38);
    sag.connect(sagDepth); for (const o of drone) sagDepth.connect(o.detune); sag.start(at);
    // falling for ever: six rough notes an octave apart, low, all sliding down, each fading in at the top and out at the bottom
    const fallG = G(0), fallLow = F('lowpass', 700, 1);
    const fall = Array.from({ length: 6 }, () => { const o = O('sawtooth', 27.5), g = G(0); chain(o, g, fallLow); o.start(at); return { o, g }; });
    chain(fallLow, fallG, bus);
    // a howl: wind, slowed to a moan, heard only through three narrow gaps that sink and waver; mostly from far off
    const howlIn = G(6), howlG = G(0), wind = play('wind', { at, loop: true, rate: 0.4, to: howlIn }) ?? noise('pink', at);
    if (!buffers.wind) wind.connect(howlIn);
    const howls = [110, 155.6, 233.1].map((f, i) => { const band = F('bandpass', f, 16), l = O('sine', 0.11 + 0.07 * i); chain(l, G(f * 0.06), band.frequency); l.start(at); chain(howlIn, band, howlG); return { band, l, f }; });
    chain(howlG, bus); chain(howlG, G(1.5), roomIn);
    // and the same wind again far higher, thin and torn, a tritone stacked on itself: voices that are not voices
    const wailG = G(0), wailOut = G(0.5);
    const wails = [466.2, 659.3, 932.3].map((f, i) => { const band = F('bandpass', f, 22), l = O('sine', 0.19 + 0.11 * i); chain(l, G(f * 0.035), band.frequency); l.start(at); chain(howlIn, band, wailG); return { band, l, f }; });
    chain(wailG, shaper(2.5), wailOut, bus); chain(wailOut, G(2), roomIn);
    // timber and iron again, nearer their own pitch, wandering from ear to ear
    const creakG = G(0), creakPan = P(0), creakTurn = O('sine', 0.13), creak = play('stress', { at, loop: true, rate: 0.8, to: creakG });
    chain(creakTurn, G(0.9), creakPan.pan); creakTurn.start(at); chain(creakG, creakPan, bus);
    // air drawn round and in: each sweep falls in pitch as it goes, and it circles from ear to ear
    const band = F('bandpass', 700, 2.4), sweep = O('sawtooth', 0.6), round = O('sine', 0.3), suckPan = P(0), suckG = G(0), suck = noise('pink', at);
    chain(sweep, G(-480), band.frequency); chain(round, G(0.8), suckPan.pan); sweep.start(at); round.start(at);
    chain(suck, band, suckG, suckPan, bus);
    // the breath that is drawn at the end
    const inF = F('highpass', 2500), inG = G(0), breath = noise('white', at);
    chain(breath, inF, inG, bus);
    // recordings, far below their pitch: the ground, timber and iron groaning, stone grinding
    const quakeG = G(0), stressG = G(0), grindG = G(0), loops = [play('quake', { at, loop: true, rate: 0.55, low: 220, to: quakeG }), play('stress', { at, loop: true, rate: 0.42, to: stressG }), play('grind', { at, loop: true, rate: 0.5, to: grindG })].filter(Boolean);
    for (const g of [quakeG, stressG, grindG]) g.connect(bus);
    // the opening: a breath snatched in (something heavy, heard backwards), a tear from high to low, and then the weight of it arriving
    {
      const first = G(level * 0.6), lift = F('lowshelf', 120), hit = at + 0.3;
      lift.gain.value = 8;
      chain(first, lift, P(pan * 0.4), pre); chain(first, G(0.4), roomIn);
      intake('slam', at, 0.3, { rate: 0.8, gain: 0.8, to: first }); intake('deep', at, 0.3, { rate: 0.6, gain: 0.7, to: first });
      const rip = F('bandpass', 5000, 1.5), re = G(0);
      env(rip.frequency, at, [[0, 5000], [0.5, 140]], true); env(re.gain, at, [[0, 0.0001], [0.04, 0.5], [0.55, 0.0001]], true);
      chain(noise('white', at, at + 0.6), rip, re, first);
      play('dark', { at: hit, gain: 1.0, rate: 0.55, to: first, shape: [[0, 1], [1.5, 0.3], [3.5, 0.001]] });
      play('slam', { at: hit, gain: 1.0, rate: 0.4, to: first });
      play('deep', { at: hit, gain: 0.7, rate: 0.5, to: first, bend: [1.8, 2.5], shape: [[0, 1], [1.2, 0.3], [2.8, 0.001]] });
      thud(hit, buffers.slam ? 0.9 : 1.4, 1.1, first);
    }
    pit = { wails, wailG, creakG, gasp: at + 1.6, bus, post, growl, growlDepth, droneG, drone, fall, fallG, howls, howlG, sweep, round, suckG, inF, inG, quakeG, stressG, grindG, turn: 0, age: 0, beat: at + 1.0, had: 0, stuff: [...drone, ...fall.map((f) => f.o), ...howls.map((h) => h.l), ...wails.map((h) => h.l), sag, creakTurn, ...(creak ? [creak] : []), growl, drift, wind, sweep, round, suck, breath, ...loops] };
  }
  /** One beat of its slow heart: something huge, struck far below. */
  function thump(when, g, to) {
    if (!play('slam', { at: when, gain: 0.7 * g, rate: 0.3, low: 260, to })) thud(when, 0.5 * g, 0.45, to);
  }
  /** Each frame while it is there: how hard it draws, how far shut it is (0 to 1), and how many pieces of buildings it has. */
  function pitFeed(grip, k, held, dt) {
    const v = pit, at = t(), c = 0.08, g = Math.min(1.3, grip);
    v.had = held; v.age += dt;
    // (the fall: an octave every six seconds, and at the end an octave in a third of one)
    v.turn += (dt / 6) * (1 + 17 * k * k);
    v.fall.forEach(({ o, g: level }, i) => { const x = (((i - v.turn) % 6) + 6) % 6; o.frequency.setTargetAtTime(27.5 * 2 ** x, at, 0.02); level.gain.setTargetAtTime(0.3 * Math.sin((Math.PI * x) / 6) ** 2, at, 0.02); });
    v.post.gain.setTargetAtTime((0.06 + 0.2 * g ** 3) * (1 + 1.1 * k), at, c);
    v.fallG.gain.setTargetAtTime(0.5 * g, at, c);
    v.droneG.gain.setTargetAtTime(0.45 * g * (1 + k), at, c);
    for (const o of v.drone) o.detune.setTargetAtTime(-500 * k * k, at, 0.03);
    v.growlDepth.gain.setTargetAtTime(0.45 * g + 0.3 * k, at, c); v.growl.frequency.setTargetAtTime(39 + 22 * k, at, c);
    // (the howl sinks as it grows, and dives as it shuts)
    const sunk = (1 - 0.22 * Math.min(1, v.age / 8)) * (1 - 0.5 * k);
    for (const h of v.howls) h.band.frequency.setTargetAtTime(h.f * sunk, at, 0.1);
    v.howlG.gain.setTargetAtTime(0.9 * g * (1 + k), at, c);
    for (const h of v.wails) h.band.frequency.setTargetAtTime(h.f * sunk, at, 0.1);
    v.wailG.gain.setTargetAtTime(1.1 * g * g * (1 + k), at, c); v.creakG.gain.setTargetAtTime(0.22 * g, at, 0.3);
    // (and every couple of seconds it draws breath: a far blast heard backwards, swelling and cut off)
    while (k === 0 && v.gasp <= at) { intake(v.gasp % 2 < 1 ? 'far' : 'tail', at, 1.5, { rate: 0.6, gain: 0.9 * g, pan: R() * 1.2 - 0.6, to: v.bus }); v.gasp = at + 2 + 1.2 * R(); }
    v.sweep.frequency.setTargetAtTime(0.5 + 1.3 * g + 9 * k * k, at, c); v.round.frequency.setTargetAtTime(0.25 + 0.65 * g + 4.5 * k * k, at, c);
    v.suckG.gain.setTargetAtTime(0.3 * g * (1 + 2 * k), at, c);
    v.inF.frequency.setTargetAtTime(2500 + 6000 * k, at, 0.03); v.inG.gain.setTargetAtTime(0.04 * g + 0.45 * k * k, at, 0.03);
    const taken = Math.min(1, held / 50);
    v.quakeG.gain.setTargetAtTime(0.8 * g * (1 + k), at, c);
    v.stressG.gain.setTargetAtTime(0.35 * g + 0.6 * taken, at, 0.3); v.grindG.gain.setTargetAtTime(0.2 * g + 0.45 * taken, at, 0.3);
    while (v.beat <= at + 0.03) { thump(Math.max(v.beat, at), g, v.bus); v.beat += Math.max(0.2, 1.25 - 0.4 * Math.min(1, g) - 0.75 * k); }
    // the world, taken too: dull and far
    ears.frequency.setTargetAtTime(20000 * (1400 / 20000) ** Math.min(1, g * 0.8 + k), at, 0.15);
    beds.gain.setTargetAtTime(Math.max(0, 1 - 0.7 * g - k), at, 0.15);
    pre.gain.setTargetAtTime(0.5 + 0.1 * g + 0.4 * k ** 3, at, 0.03);
  }
  /** It begins to shut: two great sounds heard backwards, swelling to stop dead at the moment it is gone. */
  function pitClose() {
    const at = t();
    intake('deep', at, SHUT, { rate: 0.7, gain: 1.2, to: pit.bus });
    intake('boom', at, SHUT, { rate: 0.6, gain: 0.9, to: pit.bus });
    intake('tail', at, SHUT, { rate: 0.8, gain: 0.8, to: pit.bus });
  }
  function pitShut(v) { const at = t(); v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, 0.004); for (const s of v.stuff) s.stop(at + 0.08); pit = null; }
  /** It is gone: nothing, for as long as there is nothing to see; then all it took, given back at once. */
  function pitBurst(place) {
    const at = t(), had = pit?.had ?? 0, { d, pan, near } = hear(place), level = 0.45 + 0.55 * near, recorded = Boolean(buffers.boom);
    if (pit) pitShut(pit);
    const tb = at + 0.16 + Math.min(d / 343, 0.2);
    env(hush.gain, at, [[0, 1], [0.006, 0], [tb - at - 0.004, 0], [tb - at, 1]]);
    // (what is heard now is clear again at once; the world comes back more slowly)
    env(ears.frequency, tb, [[0, 1400], [0.6, 1400], [4, 20000]], true);
    env(beds.gain, tb, [[0, 0], [2, 0.15], [7, 1]]);
    // (and for its first seconds it is too loud for anything to pass cleanly)
    env(pre.gain, tb, [[0, 0.5], [0.004, 1.1], [2, 1.1], [6, 0.5]]);
    const clear = G(level), body = G(1), shelf = F('lowshelf', 120), shudder = G(1), shake = O('sine', 23), shakeDepth = G(0);
    shelf.gain.value = 10;
    // (its body shudders, hard at first: torn more than twenty times a second)
    chain(shake, shakeDepth, shudder.gain); env(shakeDepth.gain, tb, [[0, 0.65], [2.8, 0.0001]], true); env(shake.frequency, tb, [[0, 23], [2.8, 9]], true); shake.start(tb); shake.stop(tb + 3);
    chain(clear, P(pan * 0.3), pre); chain(clear, G(0.4), roomIn); chain(clear, G(0.5), hillsIn); chain(body, G(0.8), shudder, shaper(3), G(0.5), shelf, clear);
    // the weight of it: recordings far below their pitch, and slowing as they play, as if time itself were dragged
    play('boom', { at: tb, gain: 1.0, rate: 0.55, to: body, bend: [2.2, 3.5], shape: [[0, 1], [1.5, 0.5], [4, 0.1], [7, 0.002]] });
    play('deep', { at: tb, gain: 1.0, rate: 0.45, to: body, bend: [1.8, 4], shape: [[0, 1], [2, 0.5], [5, 0.1], [8, 0.002]] });
    play('dark', { at: tb, gain: 0.9, rate: 0.5, to: body, shape: [[0, 1], [1.5, 0.4], [4, 0.05], [7, 0.001]] });
    play('slam', { at: tb, gain: 1.0, rate: 0.35, to: body });
    play('tail', { at: tb + 0.05, gain: 0.6, rate: 0.6, to: body, bend: [2, 6], shape: [[0, 1], [2, 0.7], [5, 0.2], [9, 0.003]] });
    play('quake', { at: tb, gain: 1.1, rate: 0.7, low: 240, to: body, shape: [[0, 1], [2, 0.6], [5, 0.15], [8.5, 0.002]] });
    // (and once more, lower, a moment after)
    play('deep', { at: tb + 0.95, gain: 0.6, rate: 0.33, low: 500, to: body });
    play('boom', { at: tb + 2.0, gain: 0.5, rate: 0.3, low: 400, to: body });
    play('fireball', { at: tb, gain: 0.5, rate: 0.4, to: body, shape: [[0, 1], [2, 0.4], [6, 0.002]] });
    // (and the things it took, groaning far below their pitch as they are let go)
    play('stress', { at: tb + 0.1, gain: 0.8, rate: 0.3, to: body, bend: [1.6, 6], shape: [[0, 1], [3, 0.5], [7.5, 0.002]] });
    play('grind', { at: tb, gain: 0.5, rate: 0.35, to: body, shape: [[0, 1], [2, 0.4], [6, 0.002]] });
    // made here: a roar of noise that closes down, a floor that does not move, a dull crack
    {
      const low = F('lowpass', 3200, 0.6), e = G(0);
      env(low.frequency, tb, [[0, 3200], [2.2, 80]], true); env(e.gain, tb, [[0, (recorded ? 0.6 : 1.3)], [3.2, 0.0001]], true);
      chain(noise('pink', tb, tb + 3.3), low, e, body);
      thud(tb, recorded ? 1.0 : 1.5, 1.6, body);
      const floor = G(0);
      env(floor.gain, tb, [[0, 0.0001], [0.015, 1.2], [5, 0.0001]], true);
      for (const [f, side] of [[30, -0.7], [32.6, 0.7]]) { const o = O('sine', f); chain(o, P(side), floor); o.start(tb); o.stop(tb + 5.1); }
      chain(floor, shaper(2.4), clear);
      const ce = G(0);
      env(ce.gain, tb, [[0, 1.0], [0.16, 0.0001]], true);
      chain(noise('pink', tb, tb + 0.18), F('lowpass', 2400), ce, clear);
    }
    // the ring going out: air swept upward and away to both sides, doubled against itself
    for (const side of [-0.85, 0.85]) {
      const band = F('bandpass', 300, 1.6), e = G(0), late = ctx.createDelay(0.02);
      env(band.frequency, tb, [[0, 300], [1.0, 5200 + 400 * side]], true); env(late.delayTime, tb, [[0, 0.005], [1.0, 0.001]]);
      env(e.gain, tb, [[0, 0.0001], [0.03, 0.8], [1.15, 0.0001]], true);
      chain(noise('white', tb, tb + 1.2), band, e, shaper(3), G(0.5), P(side), clear); chain(band, late, e);
    }
    // What is left in the air is a wail: wind slowed, heard through four narrow gaps a tritone apart that start high and
    // sink more than an octave as it dies, each wavering; torn, and mostly from far off.
    {
      const wailIn = G(7), e = G(0), after = G(0.75), src = play('wind', { at: tb, loop: true, rate: 0.5, to: wailIn });
      if (src) src.stop(tb + 7.1); else noise('pink', tb, tb + 7.1).connect(wailIn);
      for (const f of [311.1, 440, 622.3, 880]) {
        const band = F('bandpass', f, 22), l = O('sine', 0.3 + 0.5 * R());
        env(band.frequency, tb, [[0, f * 1.3], [0.25, f], [6.8, f * 0.35]], true);
        chain(l, G(f * 0.03), band.frequency); l.start(tb); l.stop(tb + 7.1);
        chain(wailIn, band, e);
      }
      env(e.gain, tb, [[0, 0.0001], [0.05, 1], [3, 0.8], [6.8, 0.0001]], true);
      chain(e, shaper(4), after, clear); chain(after, G(1.8), roomIn);
    }
    play('far', { at: tb + 0.9, gain: 0.4, rate: 0.7, low: 1200, to: clear, shape: [[0, 1], [3, 0.4], [8, 0.01]] });
    // what it held, thrown: each piece goes by with a whip of air
    for (let n = Math.min(9, had > 3 ? 2 + had / 12 : 0), q = 0; q < n; q++) {
      const when = tb + 0.02 + 0.5 * R(), band = F('bandpass', 800, 3), e = G(0);
      env(band.frequency, when, [[0, 700 + 500 * R()], [0.1, 3200 + 1500 * R()], [0.24, 1000]], true); swell(e.gain, when, 0.24, 0.3, 0.7);
      chain(noise('white', when, when + 0.26), band, e, P(R() * 1.8 - 0.9), clear);
    }
  }

  // ---- the whirlwind
  let gale = null;
  /** Static: a scatter of sharp ticks, thick at first. */
  function crackle(at, lasts, level, to = mix) {
    if (!roomFor(false)) return;
    const bp = F('bandpass', 1600, 0.8), pn = P(0), ctrash = [bp, pn];
    chain(bp, pn, to);
    let lastAt = -1, lastSrc = null;
    for (let n = Math.min(isLite ? 16 : 48, Math.floor(lasts * (isLite ? 24 : 60))), q = 0; q < n; q++) {
      const s = ctx.createBufferSource(), when = at + lasts * R() ** 1.5, g = G(level * (0.3 + 0.7 * R()));
      s.buffer = grain; s.playbackRate.value = 0.5 + 1.2 * R();
      chain(s, g, bp);
      track(s, [s, g]);
      s.start(when);
      if (when > lastAt) { lastAt = when; lastSrc = s; }
    }
    if (lastSrc) track(lastSrc, ctrash); else freeNodes(ctrash);
  }
  /** Thunder a little way off: no crack, only its roll. */
  function mutter(level, pan) {
    const at = t();
    if (!play('far', { at, gain: 0.35 * level, rate: 0.75 + 0.4 * R(), low: 900, pan, air: 0.3, shape: [[0, 1], [1.5, 0.5], [5, 0.01]] })) {
      const e = G(0);
      env(e.gain, at, [[0, 0.0001], [0.08, 0.5 * level], [2.2, 0.0001]], true);
      send(chain(noise('brown', at, at + 2.3), F('lowpass', 220), e, P(pan)), { air: 0.3 });
    }
  }
  function galeBegin(place) {
    if (gale) galeEnd(gale, 0.1);
    const at = t(), h = hear(place), stuff = [];
    // all of its roar is driven a little and its low end lifted; how loud it is, is set after that
    const bus = G(0), post = G(0.05), shelf = F('lowshelf', 110), out = G(1), pan = P(h.pan * 0.7), rough = G(1), growl = O('sine', 27), growlDepth = G(0);
    shelf.gain.value = 11;
    chain(growl, growlDepth, rough.gain); growl.start(at);
    chain(bus, rough, G(1.0), shaper(3), post, shelf, out, pan, mix); chain(out, G(0.3), roomIn);
    // (a floor under it that does not turn with it: two notes at the bottom of hearing, a hair apart; these are not torn)
    const floorG = G(0), floor = [[33, -0.6], [35.2, 0.6]].map(([f, side]) => { const o = O('sine', f); chain(o, P(side), floorG); o.start(at); return o; });
    chain(floorG, shaper(2.2), G(0.3), out);
    env(bus.gain, at, [[0, 0], [0.25, 1]]);
    // recordings, each on its own level: hard gusts and the open wind slowed (its body), the ground, stone and timber
    // carried round, fire rumbling and rushing, a fast stream
    const loop = (name, rate, low = 0) => { const g = G(0), s = play(name, { at, loop: true, rate, low, to: g }); g.connect(bus); if (s) stuff.push(s); return { g, s, rate }; };
    const gusts = loop('gusts', 0.7), wind = loop('wind', 0.55), quake = loop('quake', 0.7, 200), quake2 = loop('quake', 0.42, 140), deepfire = loop('firetex', 0.35, 300), grind = loop('grind', 0.9), stress = loop('stress', 0.7), fireA = loop('firetex', 0.8), fireB = loop('firewind', 1), rush = loop('rush', 1);
    // made here: its roar, low, chopped by its own turning; its middle, going round from ear to ear; the hiss of what it carries
    const chop = G(1), roarG = G(0), turn = O('sine', 3.2), flutter = O('sine', 13.5), low = noise('brown', at);
    chain(turn, G(0.35), chop.gain); chain(flutter, G(0.2), chop.gain); turn.start(at); flutter.start(at);
    chain(low, F('lowpass', 200, 0.9), chop, roarG, bus);
    const midG = G(0), midPan = P(0), round = O('sine', 1.6), mid = noise('pink', at);
    chain(round, G(0.9), midPan.pan); round.start(at); chain(mid, F('bandpass', 520, 0.7), midG, midPan, bus);
    const hissG = G(0), hissPan = P(0), round2 = O('sine', 2.3), hiss = noise('white', at);
    chain(round2, G(-0.9), hissPan.pan); round2.start(at); chain(hiss, F('highpass', 3500), hissG, hissPan, bus);
    // its voice: wind whistling, heard through three narrow gaps that waver; this is not torn, and comes from far off too
    const howlIn = G(5), howlG = G(0), voice = play('whistle', { at, loop: true, to: howlIn }) ?? noise('pink', at);
    if (!buffers.whistle) voice.connect(howlIn);
    const howls = [392, 587.3, 784].map((f, i) => { const band = F('bandpass', f, 14), l = O('sine', 0.21 + 0.13 * i); chain(l, G(f * 0.05), band.frequency); l.start(at); chain(howlIn, band, howlG); return l; });
    chain(howlG, out); chain(howlG, G(1.2), roomIn);
    gale = { growlDepth, floorG, quake2, deepfire, bus, post, out, pan, gusts, wind, quake, grind, stress, fireA, fireB, rush, roarG, turn, midG, hissG, howlG, written: 0, stuff: [...stuff, growl, ...floor, turn, flutter, low, round, mid, round2, hiss, voice, ...howls] };
    // the air snatched in toward the place
    const band = F('bandpass', 300, 1.2), e = G(0);
    env(band.frequency, at, [[0, 300], [0.9, 2600]], true); swell(e.gain, at, 1.1, 0.5 * (0.4 + 0.6 * h.near), 1.6);
    send(chain(noise('pink', at, at + 1.15), band, e, P(h.pan * 0.6)), { air: 0.3 });
  }
  /** Each frame while it is there. `p`: how fully (0 to 1); and where, what it has taken up, and how many pieces of buildings. */
  function galeFeed(place, p, written, fire, frost, spout, held, lifting, dt) {
    const v = gale, at = t(), c = 0.1, h = hear(place), near = Math.max(0, 1 - h.d / 80), taken = Math.min(1, held / 40);
    v.pan.pan.setTargetAtTime(h.pan * 0.7, at, 0.1);
    v.post.gain.setTargetAtTime((0.03 + 0.2 * p * p) * (0.5 + 0.5 * near) * (1 + 0.35 * fire), at, c);
    v.growlDepth.gain.setTargetAtTime(0.4 * p, at, c); v.floorG.gain.setTargetAtTime(0.5 * p * p * (0.4 + 0.6 * near), at, c);
    v.quake2.g.gain.setTargetAtTime(1.3 * p * (0.5 + 0.5 * near), at, c); v.deepfire.g.gain.setTargetAtTime(0.7 * p, at, c);
    pre.gain.setTargetAtTime(0.5 + 0.2 * p * near, at, 0.2);
    // (as it draws back up, all of it runs down)
    const run = lifting ? 0.55 + 0.45 * p : 1;
    for (const l of [v.gusts, v.wind, v.quake, v.grind, v.fireA]) l.s?.playbackRate.setTargetAtTime(l.rate * run * (1 + 0.15 * p), at, c);
    v.gusts.g.gain.setTargetAtTime(2.2 * p, at, c); v.wind.g.gain.setTargetAtTime(1.4 * p, at, c); v.quake.g.gain.setTargetAtTime(1.5 * p * (0.5 + 0.5 * near), at, c);
    v.grind.g.gain.setTargetAtTime(0.25 * p + 0.5 * taken, at, 0.3); v.stress.g.gain.setTargetAtTime(0.5 * taken, at, 0.3);
    v.fireA.g.gain.setTargetAtTime(1.0 * fire, at, 0.2); v.fireB.g.gain.setTargetAtTime(0.6 * fire, at, 0.2); v.rush.g.gain.setTargetAtTime(0.8 * spout * p, at, 0.2);
    v.roarG.gain.setTargetAtTime(1.4 * p, at, c); v.midG.gain.setTargetAtTime(1.7 * p, at, c); v.hissG.gain.setTargetAtTime(0.22 * p + 0.2 * frost + 0.12 * spout, at, c);
    v.turn.frequency.setTargetAtTime((2.5 + 1.2 * p) * run, at, c);
    v.howlG.gain.setTargetAtTime(0.5 * p * (1 + frost) * (0.3 + 0.7 * near), at, c);
    // its three rings, each a swish as it is written
    while (v.written < 3 && written > [0.1, 0.4, 0.7][v.written]) seal(1 + 2 * v.written++, at, 0.6 * (0.4 + 0.6 * near), true);
    // fire in it spits; frost in it is broken ice, falling without end
    if (fire > 0.2 && R() < dt * 45 * fire && roomFor(false)) { const s = ctx.createBufferSource(), bf = F('bandpass', 900 + 2500 * R(), 1.5), bg = G((0.2 + 0.5 * R()) * fire * near), bp = P(h.pan + R() - 0.5); s.buffer = grain; s.playbackRate.value = 0.4 + 0.9 * R(); chain(s, bf, bg, bp, mix); track(s, [s, bf, bg, bp]); s.start(at); }
    if (frost > 0.2 && R() < dt * 22 * frost && !play('ice', { at, gain: 0.3 * frost * near, rate: 0.8 + 1.5 * R(), pan: h.pan + R() - 0.5, air: 0.3 }) && roomFor(false)) { const s = ctx.createBufferSource(), hf = F('highpass', 5000), hg = G(0.3 * frost * near), hp = P(h.pan + R() - 0.5); s.buffer = grain; s.playbackRate.value = 2 + 2 * R(); chain(s, hf, hg, hp, mix); track(s, [s, hf, hg, hp]); s.start(at); }
    beds.gain.setTargetAtTime(1 - 0.75 * p, at, 0.3);
  }
  function galeEnd(v, over) { const at = t(); v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, over / 3); v.howlG.gain.setTargetAtTime(0, at, over / 3); for (const s of v.stuff) s.stop(at + over * 2 + 0.05); beds.gain.setTargetAtTime(1, at, 1.5); pre.gain.setTargetAtTime(0.5, at, 0.5); v.floorG.gain.setTargetAtTime(0, at, over / 3); if (gale === v) gale = null; }
  /** The stroke of lightning that brings it down: seen, then heard, as thunder is; and the funnel slammed to the ground after it. */
  function galeStrike(place) {
    const at = t(), { d, pan, near } = hear(place), level = 0.35 + 0.65 * near, tb = at + Math.min(d / 343, 0.25), recorded = Boolean(buffers.boom);
    const clap = G(level), lift = F('lowshelf', 120);
    lift.gain.value = 9;
    send(chain(clap, lift, P(pan * 0.5)), { air: 0.35, hills: 0.7 });
    play('deep', { at: tb, gain: 1.0, rate: 0.5, to: clap, shape: [[0, 1], [2, 0.5], [6, 0.01]] });
    play('quake', { at: tb, gain: 1.2, rate: 0.6, low: 220, to: clap, shape: [[0, 1], [1.5, 0.6], [5, 0.01]] });
    { const floor = G(0); env(floor.gain, tb, [[0, 0.0001], [0.015, 1.2], [4, 0.0001]], true); for (const [f, side] of [[30, -0.7], [32.6, 0.7]]) { const o = O('sine', f); chain(o, P(side), floor); o.start(tb); o.stop(tb + 4.1); } chain(floor, shaper(2.4), clap); }
    // the crack: the air torn, three times in a tenth of a second, each lower than the last
    for (const [after, lasts, cut, amount] of [[0, 0.07, 2200, 1.2], [0.035, 0.1, 1200, 0.9], [0.09, 0.2, 500, 0.8]]) {
      const e = G(0);
      env(e.gain, tb + after, [[0, amount], [lasts, 0.0001]], true);
      chain(noise('white', tb + after, tb + after + lasts + 0.02), F('highpass', cut), e, clap);
    }
    crackle(tb, 0.18, 0.5 * level);
    // its body, and then its roll, going away
    play('boom', { at: tb, gain: 1.0, rate: 1.2, to: clap });
    play('slam', { at: tb, gain: 0.9, rate: 0.7, to: clap });
    play('dark', { at: tb + 0.02, gain: 0.7, rate: 0.8, to: clap, shape: [[0, 1], [1.5, 0.3], [4, 0.001]] });
    play('far', { at: tb + 0.25, gain: 0.7, rate: 0.8, to: clap, shape: [[0, 1], [3, 0.5], [8, 0.01]] });
    play('tail', { at: tb + 0.1, gain: 0.5, rate: 0.7, to: clap, shape: [[0, 1], [2, 0.6], [6, 0.1], [12, 0.002]] });
    play('deep', { at: tb + 0.6, gain: 0.5, rate: 0.6, low: 700, pan: -pan, to: clap });
    thud(tb, recorded ? 1.2 : 1.6, 1.6, clap);
    if (!recorded) { const low = F('lowpass', 3000, 0.6), e = G(0); env(low.frequency, tb, [[0, 3000], [2.5, 120]], true); env(e.gain, tb, [[0, 1.1], [3.5, 0.0001]], true); chain(noise('pink', tb, tb + 3.6), low, e, clap); }
    // and the funnel comes down: drawn breath, then the ground struck
    const land = at + 0.3;
    intake('deep', at, 0.3, { rate: 0.7, gain: 0.7 * level });
    const ground = G(level), groundLift = F('lowshelf', 120);
    groundLift.gain.value = 9; chain(ground, groundLift, mix);
    thud(land, 1.5, 1.4, ground);
    play('slam', { at: land, gain: 1.0, rate: 0.4, to: ground });
    play('dark', { at: land, gain: 0.8, rate: 0.5, to: ground, shape: [[0, 1], [1.5, 0.3], [4, 0.001]] });
  }

  // ---- the four plain spells
  /** A sound that lasts as long as something is held: its own way out, its own place from side to side, and all that must stop with it. */
  const voice = (sends = { air: 0.2 }) => {
    const bus = G(0), out = P(0), stuff = [];
    send(chain(bus, out), sends);
    return {
      bus, out, stuff,
      /** A recording going round and round, on its own level. */
      loop(name, o = {}) { const g = G(0), s = play(name, { ...o, at: t(), loop: true, to: g }); g.connect(bus); if (s) stuff.push(s); return { g, s, rate: o.rate ?? 1 }; },
      /** Noise through whatever is given, on its own level. */
      noise(kind, ...through) { const n = noise(kind, t()), g = G(0); stuff.push(n); chain(n, ...through, g, bus); return g; },
      /** Something that swings a value to and fro. */
      swing(f, depth, param) { const o = O('sine', f); chain(o, G(depth), param); o.start(t()); stuff.push(o); return o; },
      place(p) { const h = hear(p); out.pan.setTargetAtTime(h.pan * 0.8, t(), 0.1); return h; },
      end(over = 0.3) { const at = t(); bus.gain.cancelScheduledValues(at); bus.gain.setTargetAtTime(0, at, over / 3); for (const s of stuff) s.stop(at + over * 2 + 0.05); },
    };
  };
  const to = (param, value, k = 0.08) => aim(param, value, k, t());
  const shot = (names, o) => play(names[Math.floor(R() * names.length)], o);
  let flame = null, drawn = null, jet = null, bloom = null, blaze = null, blazeLook = 0, blazeAmount = 0, blazeIdle = 0, crack = 0, boom = 0, sprout = 0, jetAge = 0, bloomAge = 0;

  // Fire gathered at the staff: crackle close by, and under it a roar that grows as it is held.
  function flameFeed(c) {
    if (!flame) {
      const v = voice({ air: 0.15 });
      v.stove = v.loop('stove', { rate: 1.15 }); v.tex = v.loop('firetex', { rate: 0.7, low: 600 });
      v.roar = v.noise('pink', F('bandpass', 320, 0.6)); v.low = v.noise('brown', F('lowpass', 130));
      flame = v;
    }
    to(flame.stove.g.gain, 0.6 + 0.9 * c); to(flame.tex.g.gain, 1.0 * c); to(flame.roar.gain, 0.12 + 0.5 * c); to(flame.low.gain, 0.2 + 0.8 * c);
    to(flame.bus.gain, 0.3 + 0.5 * c);
  }
  // Wind gathered: the air round about drawn in to the staff, faster the longer it is held.
  function drawnFeed(c) {
    if (!drawn) {
      const v = voice({ air: 0.2 });
      v.gusts = v.loop('gusts', { rate: 0.9 }); v.band = F('bandpass', 500, 0.9); v.air = v.noise('pink', v.band); v.low = v.noise('brown', F('lowpass', 150));
      v.turn = v.swing(1.2, 0.7, v.out.pan);
      drawn = v;
    }
    to(drawn.gusts.g.gain, 1.0 + 1.6 * c); drawn.gusts.s?.playbackRate.setTargetAtTime(0.9 + 0.6 * c, t(), 0.08);
    to(drawn.band.frequency, 500 + 1300 * c); to(drawn.air.gain, 0.15 + 0.5 * c); to(drawn.low.gain, 0.15 + 0.7 * c); to(drawn.turn.frequency, 1.2 + 4 * c);
    to(drawn.bus.gain, 0.5 + 0.6 * c);
  }
  // Frost poured: a hard hissing jet from the staff with a cold wind in it and weight under it; and where it lands, ice
  // forming and breaking, heard from there. Over water the ice is thick, and booms.
  function jetFeed(c, dt) {
    if (!jet) {
      const v = voice({ air: 0.2 }), w = voice({ air: 0.35 });
      v.hiss = v.noise('white', F('bandpass', 4200, 0.6)); v.body = v.noise('pink', F('bandpass', 900, 0.7)); v.low = v.noise('brown', F('lowpass', 170));
      v.whistle = v.loop('whistle', { rate: 1.4 }); v.gusts = v.loop('gusts', { rate: 1.15 }); v.burn = v.loop('iceburn', {});
      v.there = w;
      // (it starts with a rush)
      const e = G(0), at = t(); swell(e.gain, at, 0.45, 0.6, 0.5); send(chain(noise('white', at, at + 0.5), F('highpass', 1800), e), { air: 0.2 });
      jet = v; jetAge = 0; crack = 0.15; boom = 0.6;
    }
    jetAge += dt;
    const v = jet, on = Math.min(1, jetAge / 0.25);
    to(v.hiss.gain, 0.42); to(v.body.gain, 0.4); to(v.low.gain, 0.85); to(v.whistle.g.gain, 0.7); to(v.gusts.g.gain, 0.9); to(v.burn.g.gain, 0.8);
    to(v.bus.gain, 0.75 * on);
    if (!c.target) return;
    const h = v.there.place(c.target), level = 0.35 + 0.65 * h.near, grown = Math.min(1, c.spread / 5.5);
    to(v.there.bus.gain, 1);
    crack -= dt; boom -= dt;
    // ice breaking as it forms, far below its own pitch so that it cracks and does not tinkle; more of it as it spreads
    if (crack <= 0) { crack = (0.14 + 0.3 * R()) / (0.6 + 0.8 * grown); shot(['ice', 'ice3', 'ice4', 'icescrape'], { gain: (0.3 + 0.5 * R()) * level, rate: 0.4 + 0.45 * R(), low: 5000, pan: h.pan + R() * 0.6 - 0.3, to: v.there.bus }); }
    if (boom <= 0) {
      boom = c.water ? 0.7 + 0.8 * R() : 1.5 + 1.5 * R();
      shot(['ice2'], { gain: (c.water ? 0.9 : 0.5) * level, rate: 0.28 + 0.2 * R(), low: 2500, pan: h.pan, to: v.there.bus });
      thud(t(), (c.water ? 0.7 : 0.35) * level, 0.5, v.there.bus);
    }
  }
  // Another's frost (a duel): the same sound, kept apart from your own, and quieter the further off they stand.
  const other = { jet: null, jetAge: 0, crack: 0, boom: 0 };
  function jetFeedTheirs(c, dt) {
    const mine = [jet, jetAge, crack, boom];
    [jet, jetAge, crack, boom] = [other.jet, other.jetAge, other.crack, other.boom];
    jetFeed(c, dt);
    if (c.from) to(jet.bus.gain, 0.75 * Math.min(1, jetAge / 0.25) * (0.25 + 0.75 * hear(c.from).near));
    [other.jet, other.jetAge, other.crack, other.boom] = [jet, jetAge, crack, boom];
    [jet, jetAge, crack, boom] = mine;
  }
  // Growth poured: the ground stirring, deep; grass, leaves and tree tops in a breeze that was not there; wood creaking as
  // it grows; and, the longer it is poured, birds. Heard from where it lands.
  function bloomFeed(c, dt) {
    if (!bloom) {
      const v = voice({ air: 0.3 });
      v.quake = v.loop('quake', { rate: 0.5, low: 130 }); v.low = v.noise('brown', F('lowpass', 95));
      v.band = F('bandpass', 1200, 0.8); v.airy = v.noise('pink', v.band); v.swing(0.7, 450, v.band.frequency);
      v.grass = v.loop('grassy', { rate: 1.1 }); v.trees = v.loop('treetops', { high: 300 }); v.birds = v.loop('birds', { high: 1100 }); v.creaks = v.loop('creaks', { rate: 0.8 });
      bloom = v; bloomAge = 0; sprout = 0.2;
      // (it lands with a soft rush of air and leaves)
      const at = t(), h = hear(c.target), e = G(0); swell(e.gain, at, 0.7, 0.35 * (0.4 + 0.6 * h.near), 0.6); send(chain(noise('pink', at, at + 0.75), F('bandpass', 900, 0.8), e, P(h.pan)), { air: 0.3 });
      play('leaves', { gain: 0.5 * (0.4 + 0.6 * h.near), rate: 1.1, pan: h.pan, air: 0.3 });
    }
    bloomAge += dt;
    const v = bloom, h = v.place(c.target), level = 0.4 + 0.6 * h.near, grown = Math.min(1, c.spread / 5.8), k = 0.4;
    to(v.quake.g.gain, 0.7 * grown, k); to(v.low.gain, 0.3 + 0.4 * grown, k); to(v.airy.gain, 0.16, k);
    to(v.grass.g.gain, 1.3, k); to(v.trees.g.gain, 0.9 * grown, k); to(v.creaks.g.gain, 0.9, k);
    // (the birds are not there at once: they come)
    to(v.birds.g.gain, 1.4 * Math.min(1, Math.max(0, bloomAge - 1) / 3.5), 0.6);
    to(v.bus.gain, 0.7 * level, 0.3);
    sprout -= dt;
    if (sprout <= 0) { sprout = 0.25 + 0.4 * R(); shot(['leaves'], { gain: (0.2 + 0.25 * R()) * level, rate: 1.1 + 0.6 * R(), pan: h.pan + R() - 0.5, air: 0.3 }); }
  }
  // Fire burning near them: crackle and a low roar, as much as there is of it within a stone's throw; and it spits.
  function blazeFeed(fire, dt) {
    blazeLook -= dt;
    if (blazeLook <= 0) { blazeLook = 0.25; blazeAmount = Math.min(1, (fire.near(eye.x, eye.z, 26) / 110) ** 0.6 + 0.2 * Math.min(1, fire.burning / 700)); }
    if (!blaze && loaded && blazeAmount > 0.01) {
      const v = voice({ air: 0.25 });
      v.stove = v.loop('stove', { rate: 0.9 }); v.stove2 = v.loop('stove', { rate: 0.62, low: 1800 }); v.tex = v.loop('firetex', { rate: 0.6, low: 700 });
      v.roar = v.noise('pink', F('bandpass', 280, 0.6)); v.low = v.noise('brown', F('lowpass', 140));
      // (nothing here swings a level to and fro: a roar that beats is a rotor, and a swing left running when its level has
      // gone to nothing is still heard)
      to(v.bus.gain, 1, 0.3);
      blaze = v;
    }
    if (!blaze) return;
    const a = blazeAmount, k = 0.5;
    to(blaze.stove.g.gain, 1.1 * a, k); to(blaze.stove2.g.gain, 0.9 * a, k); to(blaze.tex.g.gain, 0.9 * a * a, k); to(blaze.roar.gain, 0.22 * a, k); to(blaze.low.gain, 0.6 * a, k);
    // (and when there is none left, none of it is left)
    if (a <= 0.004) {
      blazeIdle += dt;
      if (blazeIdle > 1.5) { blaze.end(0.4); blaze = null; blazeIdle = 0; return; }
    } else blazeIdle = 0;
    to(blaze.bus.gain, a > 0.004 ? 1 : 0, 0.3);
    if (a > 0.05 && R() < dt * 14 * a && roomFor(false)) { const s = ctx.createBufferSource(), bf = F('bandpass', 800 + 2200 * R(), 1.5), bg = G((0.15 + 0.45 * R()) * a), bp = P(R() * 1.6 - 0.8); s.buffer = grain; s.playbackRate.value = 0.35 + 0.8 * R(); chain(s, bf, bg, bp, mix); track(s, [s, bf, bg, bp]); s.start(t()); }
  }
  /** Something that happens at an instant. */
  let bite = null;
  const wards = { you: null, foe: null };
  let cleaveDraw = null, purpleHum = null, purpleEat = 0, domainHum = null, domainCut = 0, domainWater = null, domainPlash = 0;
  // ---- Gather: the ground groaning as it is pulled up, stone grinding in the air, the wind going up to the ball; slab
  // after slab tearing out of the meadow and striking it; then nothing at all; then it lands. All of it recordings
  // (the ones the hill and the Cleave have), none of it made here.
  let moon = null, moonTore = 0, moonStruck = 0, moonFell = 0;
  function moonShut(v, fade = 0.3) { const at = t(); v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, fade / 3); for (const s of v.stuff) s?.stop(at + fade * 2 + 0.1); moon = null; }
  function moonOpen() {
    if (moon) moonShut(moon, 0.1);
    const at = t(), bus = G(1), stuff = [];
    chain(bus, pre); chain(bus, G(0.3), roomIn);
    const loop = (name, rate, low = 0) => { const g = G(0), s = play(name, { at, loop: true, rate, low, to: g }); g.connect(bus); if (s) stuff.push(s); return { g, s }; };
    moon = { bus, stuff, quake: loop('quake', 0.8, 300), grind: loop('grind', 0.5), wind: loop('wind', 0.55), stress: loop('stress', 0.42) };
    play('swoosh', { at, gain: 0.45, rate: 0.55 }); play('glint', { at, gain: 0.22, rate: 0.5, air: 0.3 });
  }
  function moonFeed(g) {
    const at = t(), ph = g.phase;
    if ((ph === 'rise' || ph === 'gather') && !moon) moonOpen();
    if (!moon) return;
    if (ph === 'idle' || ph === 'after' || ph === 'fade') { moonShut(moon, ph === 'after' ? 0.05 : 0.4); return; }
    // (louder and lower the bigger the ball; and when it is let go, all of it stops)
    const h = g.heat, still = ph === 'fall' ? 0 : 1 - g.quiet, c = ph === 'gather' ? 0.14 : 0.05;
    // (kept under the choir, which is what is to be heard: these are felt more than heard)
    moon.quake.g.gain.setTargetAtTime((0.16 + 0.62 * h) * still, at, c);
    moon.grind.g.gain.setTargetAtTime((0.03 + 0.34 * h) * still, at, c);
    moon.wind.g.gain.setTargetAtTime((0.12 + 0.4 * h) * still, at, c);
    moon.stress.g.gain.setTargetAtTime((0.06 + 0.3 * h + 0.5 * (g.tremble > 0.9 ? 1 : 0)) * still, at, c);
    if (moon.wind.s) moon.wind.s.playbackRate.setTargetAtTime(0.55 + 0.5 * h, at, 0.3);
  }
  function moonCue(what, o) {
    const at = t();
    if (what === 'gatherTear') {
      // a slab comes out of the ground: rock cracking and lifting, lower the bigger it is (no more than ten a second are heard)
      if (at - moonTore < 0.1) return; moonTore = at;
      const { pan, near } = hear(o), big = Math.min(1, o.size / 6), name = ['rockup', 'rockbreak', 'crack'][Math.floor(Math.random() * 3)];
      play(name, { at, gain: (0.22 + 0.5 * big) * (0.3 + 0.7 * near), rate: 1.15 - 0.5 * big + 0.12 * (Math.random() - 0.5), pan: pan * 0.8 });
    } else if (what === 'gatherDock') {
      // and strikes the ball, far up: a dull knock, late by the time it takes to come down
      if (at - moonStruck < 0.13) return; moonStruck = at;
      const big = Math.min(1, o.size / 6);
      play(Math.random() < 0.5 ? 'rockhit' : 'thump', { at: at + 0.15, gain: 0.16 + 0.42 * big, rate: 0.78 - 0.3 * big + 0.1 * (Math.random() - 0.5), low: 1700 });
    } else if (what === 'gatherBeam') {
      // its beam strikes the ground: a crack of light, and the ground answering low
      const { pan, near } = hear(o), level = 0.5 + 0.5 * near;
      play('zap', { at, gain: 0.5 * level, rate: 0.55, pan: pan * 0.5, air: 0.3 });
      play('thunder', { at, gain: 0.55 * level, rate: 1.25, pan: pan * 0.4, air: 0.3, shape: [[0, 1], [1.2, 0.5], [2.6, 0.001]] })?.stop(at + 2.8);
      play('slam', { at: at + 0.03, gain: 0.6 * level, rate: 0.6, air: 0.25 });
      play('deep', { at: at + 0.05, gain: 0.5 * level, rate: 0.8 });
      play('rockbreak', { at: at + 0.12, gain: 0.5 * level, rate: 0.7, pan: pan * 0.6 });
    } else if (what === 'gatherStrain') {
      // the ball strains against itself before it is crushed: stone under load, rising
      play('stress', { at, gain: 0.7, rate: 0.7, shape: [[0, 0.05], [0.45, 0.8], [0.6, 1], [0.66, 0.001]] })?.stop(at + 0.72);
      play('creaks', { at, gain: 0.45, rate: 0.6, shape: [[0, 0.1], [0.55, 1], [0.66, 0.001]] })?.stop(at + 0.72);
    } else if (what === 'gatherCrush') {
      // and is crushed: everything in it breaks at once, far up, and the blow of it comes down
      duck(at, 0.5, 0.5);
      play('rockbreak', { at, gain: 1.0, rate: 0.52 - 0.05 * o.n, air: 0.2 });
      play('crack', { at, gain: 0.95, rate: 0.6, air: 0.25 });
      play('crack', { at: at + 0.06, gain: 0.7, rate: 0.9, air: 0.25 });
      play('thunder', { at, gain: 0.6, rate: 1.5, air: 0.3, shape: [[0, 1], [0.5, 0.5], [1.1, 0.001]] })?.stop(at + 1.2);
      play('boom', { at: at + 0.03, gain: 0.55, rate: 0.8, air: 0.3 });
      play('slam', { at: at + 0.02, gain: 0.9, rate: 0.5, air: 0.25 });
      play('deep', { at: at + 0.04, gain: 0.85, rate: 0.7 });
      play('rubble', { at: at + 0.1, gain: 0.5, rate: 0.75, low: 2600, shape: [[0, 1], [0.8, 0.4], [1.6, 0.001]] })?.stop(at + 1.8);
      play('shock', { at: at + 0.05, gain: 0.4, rate: 0.6, air: 0.3 });
    } else if (what === 'gatherWhoosh') {
      // The shock is heard coming and going by: a rush of air that swells to the instant it is there (`lead` s from
      // now) and tears away after it. It is inside the head, with what tells you a blow has landed: the roar of the
      // landing does not press it down.
      const tp = at + o.lead, v = 0.75 + 0.5 * o.near;
      play('swoosh', { at: tp - 0.5, gain: 1.5 * v, rate: 0.55, to: head, shape: [[0, 0.05], [0.42, 0.7], [0.5, 1], [1.2, 0.5], [2.6, 0.001]] })?.stop(tp + 2.3);
      play('swoosh', { at: tp - 0.22, gain: 1.1 * v, rate: 0.9, to: head });
      play('rush', { at: Math.max(at, tp - 0.4), gain: 1.3 * v, rate: 1.0, to: head, shape: [[0, 0.05], [0.36, 0.8], [0.44, 1], [1.0, 0.45], [2.4, 0.001]] })?.stop(tp + 2.2);
      play('gusts', { at: Math.max(at, tp - 0.3), gain: 1.0 * v, rate: 1.15, to: head, shape: [[0, 0.1], [0.3, 1], [1.2, 0.5], [3.2, 0.001]] })?.stop(tp + 3.1);
      play('wind', { at: tp, gain: 0.8 * v, rate: 0.8, shape: [[0, 0.6], [0.2, 1], [2, 0.4], [4.5, 0.001]] })?.stop(tp + 4.7);
    } else if (what === 'gatherWave') {
      // the wall of air from where it landed reaches whoever cast it
      // (the blow of it on the body as it arrives; its rush is `gatherWhoosh`)
      play('thump', { at, gain: 0.9 + 0.5 * o.near, rate: 0.55, to: head });
      play('shock', { at, gain: 0.6 + 0.4 * o.near, rate: 0.7, to: head });
      play('dust', { at: at + 0.1, gain: 0.7, rate: 0.9 });
      play('leaves', { at: at + 0.15, gain: 0.4, rate: 0.9, shape: [[0, 1], [1.5, 0.5], [3, 0.001]] })?.stop(at + 3.2);
    } else if (what === 'gatherHush') {
      // let go: everything stops, and the stillness is all but silence
      duck(at, 0.05, 1.7);
      play('glint', { at, gain: 0.18, rate: 0.4, rev: true, low: 2400, shape: [[0, 1], [0.5, 0.001]] })?.stop(at + 0.6);
    } else if (what === 'gatherFall') {
      // it comes down: the air it pushes, louder until it lands
      play('rush', { at, gain: 0.7, rate: 0.5, shape: [[0, 0.03], [1.1, 0.5], [1.8, 1], [2.2, 0.001]] })?.stop(at + 2.4);
      // (and the fire it falls in: a roar that comes up under the choir)
      play('fireball', { at: at + 0.1, gain: 0.6, rate: 0.6, shape: [[0, 0.05], [0.8, 0.6], [1.7, 1], [2.1, 0.001]] })?.stop(at + 2.3);
      play('firewind', { at: at + 0.1, gain: 0.5, rate: 0.75, shape: [[0, 0.05], [1.0, 0.7], [1.8, 1], [2.1, 0.001]] })?.stop(at + 2.3);
    } else if (what === 'gatherImpact') {
      const { pan, near } = hear(o), level = 0.55 + 0.45 * near;
      play('boom', { at, gain: 1.0 * level, rate: 0.6, pan: pan * 0.4, air: 0.35, hills: 0.5 });
      play('boom', { at: at + 0.35, gain: 0.7 * level, rate: 0.42, pan: -pan * 0.3, air: 0.4, hills: 0.7 });
      play('thunder', { at: at + 0.1, gain: 0.7 * level, rate: 0.7, air: 0.4, hills: 0.6 });
      // (and the fire of it: a ball of it going up, and the place burning after)
      play('fireball', { at: at + 0.35, gain: 0.9 * level, rate: 0.45, air: 0.3 });
      play('firewind', { at: at + 0.4, gain: 0.7 * level, rate: 0.6, shape: [[0, 1], [3, 0.7], [7, 0.3], [11, 0.001]] })?.stop(at + 11.5);
      play('thunder', { at: at + 1.1, gain: 0.5 * level, rate: 0.5, air: 0.5, hills: 0.8 });
      play('rockbreak', { at, gain: 0.9 * level, rate: 0.45, pan: pan * 0.5 });
      play('slam', { at, gain: 0.95 * level, rate: 0.4, air: 0.3 });
      play('deep', { at, gain: 1.0 * level, rate: 0.6 });
      play('dark', { at: at + 0.4, gain: 0.7 * level, rate: 0.6 });
      play('quake', { at, gain: 1.3 * level, rate: 0.8, low: 280, shape: [[0, 1], [2, 0.8], [5, 0.4], [9, 0.06], [11.5, 0.001]] })?.stop(at + 12);
      play('rubble', { at: at + 0.25, gain: 0.9 * level, rate: 0.85, pan: pan * 0.7, air: 0.25 });
      play('rubble', { at: at + 1.8, gain: 0.5 * level, rate: 0.7, pan: -pan * 0.4, air: 0.3 });
      play('dust', { at: at + 1.2, gain: 0.7 * level, pan: pan * 0.5, air: 0.2 });
      play('far', { at: at + 0.9, gain: 0.45 * level, rate: 0.8, low: 1500, pan: -pan * 0.5, shape: [[0, 1], [3, 0.5], [7, 0.02]] })?.stop(at + 8.5);
      play('tail', { at: at + 0.06, gain: 0.5 * level, rate: 0.7, air: 0.3, shape: [[0, 1], [2, 0.8], [5, 0.4], [9, 0.1], [15, 0.003]] })?.stop(at + 16);
    } else if (what === 'gatherLand') {
      // a piece of it lands
      if (at - moonFell < 0.09) return; moonFell = at;
      const { pan, near } = hear(o), big = Math.min(1, o.size / 6);
      play('rockhit', { at, gain: (0.25 + 0.5 * big) * (0.25 + 0.75 * near), rate: 0.95 - 0.4 * big, pan: pan * 0.8 });
    }
  }

  /** A rush of air through a band that moves: `from` to `to` (Hz) over `lasts` seconds. */
  function swoosh(at, from, to, lasts, level, o = {}) {
    if (!roomFor(o.to === head)) return;
    const band = F('bandpass', from, o.q ?? 1.4), e = G(0), pn = P(o.pan ?? 0), s = noise(o.kind ?? 'pink', at, at + lasts + 0.05), trash = [s, band, e, pn];
    env(band.frequency, at, [[0, from], [lasts, to]], true);
    env(e.gain, at, [[0, 0.0001], [o.rise ?? lasts * 0.35, level], [lasts, 0.0001]], true);
    send(chain(s, band, e, pn), { air: o.air ?? 0.25, to: o.to ?? mix }, trash);
    track(s, trash);
  }
  /** Steel: a few notes not in tune with one another, which is what makes it metal and not a bell. */
  function steel(at, base, level, lasts, to = head, rise = 0) {
    for (const [k, g, d] of [[1, 1, 1], [1.505, 0.55, 0.8], [2.41, 0.38, 0.6], [3.87, 0.22, 0.4], [5.13, 0.12, 0.25]]) {
      const o = O('sine', base * k), e = G(0);
      if (rise) o.frequency.exponentialRampToValueAtTime(base * k * (1 + rise), at + 0.12);
      chain(o, e, to); env(e.gain, at, [[0, 0.0001], [0.003, level * g], [lasts * d, 0.0001]], true);
      o.start(at); o.stop(at + lasts * d + 0.05);
    }
  }
  // ---- The Ten Shadows: Mahoraga
  // The words: each a deep temple bell, struck once, and a breath under it shaped like a voice; the last, his name, a
  // bell an octave down with the ground's own note under it. Under all of the ritual a drone of two low notes that beat,
  // and a heart. Then the shadow running out, a groan out of the ground as he rises, and silence: the world is taken
  // away (`hush`) and a thin tone is left in the ears, until the ground goes out from under it all.
  // The wheel: the sound of him. A ratchet's three clicks and then one great clank of iron, out of tune with itself, and
  // a ring that hangs a long time after: every step he takes toward what is done to him.
  // His feet: the ground struck, and the grass or water it is struck through. His blade: a deep tearing of air.
  let mh = null, mhPres = null;
  const heardAt = (p) => (p ? hear(p) : { pan: 0, near: 1, d: 0 });
  function bell(at, base, level, lasts, to = mix, pan = 0) {
    if (!roomFor(to === head)) return;
    const out = P(pan); out.connect(to);
    let lastO = null, maxD = 0;
    for (const [k, g, d] of [[0.5, 0.5, 1], [1, 1, 0.85], [2.0, 0.35, 0.6], [2.76, 0.3, 0.45], [5.4, 0.12, 0.25], [8.9, 0.05, 0.15]]) {
      const o = O('sine', base * k), e = G(0); chain(o, e, out);
      env(e.gain, at, [[0, 0.0001], [0.008, level * g], [lasts * d, 0.0001]], true); o.start(at); o.stop(at + lasts * d + 0.05);
      track(o, [o, e]);
      if (d >= maxD) { maxD = d; lastO = o; }
    }
    if (lastO) track(lastO, [out]);
  }
  function voiceBreath(at, lasts, level, from = 500, to = 1100, pan = 0) {
    // (noise through two moving bands, as a mouth shapes a sound)
    const n = noise('pink', at, at + lasts + 0.1), a = F('bandpass', from, 5), b = F('bandpass', from * 2.4, 6), e = G(0), m = G(1);
    env(a.frequency, at, [[0, from], [lasts * 0.5, to], [lasts, from * 0.8]], true); env(b.frequency, at, [[0, from * 2.4], [lasts, to * 2.2]], true);
    chain(n, a, m); chain(n, b, G(0.6), m);
    env(e.gain, at, [[0, 0.0001], [lasts * 0.25, level], [lasts * 0.7, level * 0.6], [lasts, 0.0001]], true);
    send(chain(m, e, P(pan)), { air: 0.5, hills: 0.3 });
  }
  function clicks(at, n, gap, level, pan = 0, hi = 2400) {
    const count = isLite ? Math.min(n, 8) : n;
    if (!count || !roomFor(false)) return;
    const bus = G(1), hp = F('highpass', hi, 0.7), lp = F('lowpass', hi * 3, 0.7), pn = P(pan), trash = [bus, hp, lp, pn];
    send(chain(bus, hp, lp, pn), { air: 0.3 }, trash);
    let lastS = null;
    for (let i = 0; i < count; i++) {
      const when = at + i * gap, e = G(0), s = noise('white', when, when + 0.02);
      env(e.gain, when, [[0, level], [0.012, 0.0001]], true);
      chain(s, e, bus);
      track(s, [s, e]);
      lastS = s;
    }
    if (lastS) track(lastS, trash); else freeNodes(trash);
  }
  function clank(at, level, pan = 0, big = 1) {
    // the wheel turning a notch: the ratchet, the iron, the ring that hangs on
    clicks(at, 3, 0.034, 0.5 * level, pan, 1800);
    const t0 = at + 0.1, out = P(pan); send(out, { air: 0.5, hills: 0.5 });
    for (const [f, g, d] of [[82.4, 1, 2.6], [124.1, 0.6, 2.0], [198.6, 0.45, 1.6], [319.1, 0.3, 1.2], [517, 0.16, 0.8], [833, 0.08, 0.5]]) {
      const o = O(f < 150 ? 'triangle' : 'sine', f * (big > 1 ? 0.84 : 1)), e = G(0); chain(o, e, out);
      env(e.gain, t0, [[0, 0.0001], [0.004, 0.34 * level * g], [d * (0.8 + 0.5 * big), 0.0001]], true); o.start(t0); o.stop(t0 + d * (0.8 + 0.5 * big) + 0.05);
    }
    { const n = noise('white', t0, t0 + 0.08), e = G(0); env(e.gain, t0, [[0, 0.7 * level], [0.07, 0.0001]], true); send(chain(n, F('bandpass', 1500, 0.9), shaper(2), e, P(pan)), { air: 0.4 }); }
    thud(t0, 0.55 * level * big, 0.9, mix);
    play('clang', { at: t0, gain: 0.55 * level, rate: 0.55, pan, air: 0.5, hills: 0.4 });
  }
  function boomAt(at, level, pan = 0, lasts = 3) {
    const sub = O('sine', 54), sg = G(0); chain(sub, sg, mix); env(sub.frequency, at, [[0, 58], [lasts, 22]], true); env(sg.gain, at, [[0, 0.0001], [0.02, 0.8 * level], [lasts, 0.0001]], true); sub.start(at); sub.stop(at + lasts + 0.1);
    const n = noise('brown', at, at + lasts), lp = F('lowpass', 900, 0.6), e = G(0); env(lp.frequency, at, [[0, 1600], [lasts, 120]], true); env(e.gain, at, [[0, 0.0001], [0.01, 0.9 * level], [lasts, 0.0001]], true);
    send(chain(n, lp, shaper(2.5), e, P(pan)), { air: 0.5, hills: 0.7 });
    { const c = noise('white', at, at + 0.15), e2 = G(0); env(e2.gain, at, [[0, 0.8 * level], [0.13, 0.0001]], true); send(chain(c, F('highpass', 900, 0.7), shaper(3), e2, P(pan)), { air: 0.4 }); }
    play('boom', { at, gain: 0.8 * level, rate: 0.6, pan, hills: 0.5 }); play('slam', { at, gain: 0.7 * level, rate: 0.5, pan, air: 0.3 });
  }
  function mhDrone(at, wild) {
    const v = { bus: G(0), stuff: [] }; send(v.bus, { air: 0.4, hills: 0.4 });
    env(v.bus.gain, at, [[0, 0.0001], [3.5, wild ? 0.5 : 0.25]], true);
    for (const [f, g] of [[36.7, 0.5], [55, 0.32], [55.6, 0.32], [73.4, 0.12]]) { const o = O('sine', f), e = G(g); chain(o, e, v.bus); o.start(at); v.stuff.push(o); }
    const n = noise('brown', at), lp = F('lowpass', 220, 0.7), ng = G(0.35); chain(n, lp, ng, v.bus); v.stuff.push(n, ...waver(ng, at, 0, [0.31, 0.53], 0.2));
    // (a heart, slow and heavy)
    for (let i = 0; i < 6; i++) { const when = at + 0.7 + i * 0.9; thud(when, 0.22 + 0.06 * i, 0.3, v.bus); thud(when + 0.22, 0.14 + 0.04 * i, 0.25, v.bus); }
    return v;
  }
  function mhEnd(over = 0.8) { const v = mh; if (!v) return; const at = t(); v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, over / 3); for (const s of v.stuff) { try { s.stop(at + over * 2 + 0.1); } catch { /* done */ } } mh = null; }
  // Lize: each word a dry low note under a breath; the embers a hiss running out over the ground; her hand closing a
  // small bright click; every explosion a crack and a boom, the bigger the deeper and the longer, and what it breaks.
  function lizeCue(o) {
    const at = t(), w = o.what, h = heardAt(o.p), pan = h.pan, nr = o.p ? 0.25 + 0.75 * h.near : 1;
    if (w === 'word') { bell(at, [130.8, 116.5, 98][o.n] ?? 98, o.n === 2 ? 0.35 : 0.2, o.n === 2 ? 4 : 2.5, head); voiceBreath(at + 0.02, 0.8 + 0.2 * o.n, 0.25, 500, 1100); }
    else if (w === 'commit') {
      // (the fuse: a hiss and sputter, running out)
      const n = noise('white', at, at + 1.2), bp = F('bandpass', 3800, 1.2), e = G(0); env(bp.frequency, at, [[0, 3000], [1.1, 5200]], true); env(e.gain, at, [[0, 0.0001], [0.05, 0.22], [1.0, 0.18], [1.1, 0.0001]], true);
      send(chain(n, bp, e), { air: 0.3 });
      clicks(at, 14, 0.07, 0.05, 0, 4200);
    }
    else if (w === 'pin') { play('clang', { at, gain: 0.28, rate: 3.2, to: head }); play('glint', { at: at + 0.02, gain: 0.25, rate: 2.2, to: head }); }
    else if (w === 'bang') { duck(at, 0.1, 0.9); boomAt(at, 1.1, 0, 3.2); play('rockbreak', { at, gain: 0.35, rate: 1.4 }); }
    else if (w === 'boom' || w === 'mend' || w === 'gone') {
      if (!rateOk('lz:boom', isLite ? 0.08 : 0.04, at)) return;
      const b = Math.min(1.5, Math.max(0.3, o.big ?? 1));
      if (b > 0.9) boomAt(at, (0.5 + 0.4 * b) * nr, pan, 1.4 + 1.6 * b);
      else { play('boom', { at, gain: (0.4 + 0.5 * b) * nr, rate: 1.4 - 0.4 * b + 0.15 * Math.random(), pan, hills: 0.4 }); const c = noise('white', at, at + 0.12), hf = F('highpass', 1200, 0.7), sh = shaper(3), e2 = G(0), pn = P(pan), trash = [c, hf, sh, e2, pn]; env(e2.gain, at, [[0, 0.5 * b * nr], [0.1, 0.0001]], true); send(chain(c, hf, sh, e2, pn), { air: 0.4 }, trash); track(c, trash); }
      if (b > 0.6) debris(0.25 * b * nr, pan);
    }
    else if (w === 'mark') { if (!rateOk('lz:mark', 0.06, at)) return; play('glint', { at, gain: 0.12 * nr, rate: 0.7, pan, shape: [[0, 0.2], [0.4, 1], [0.6, 0.001]] })?.stop(at + 0.65); }
    else if (w === 'snap') { play('snap', { at, gain: 0.4 * nr, rate: 2.2, pan }); }
    else if (w === 'throw' || w === 'dive') swoosh(at, 900, 220, 0.35, 0.3 * nr, { pan });
    else if (w === 'cut') { play('slash', { at, gain: 0.5 * nr, rate: 1.1, pan }); play('shing', { at, gain: 0.3 * nr, rate: 1.4, pan }); }
    else if (w === 'land') thud(at, 0.4 * (o.big ?? 0.5) * nr, 0.35, mix);
    else if (w === 'hurt') play('thump', { at, gain: 0.3 * (o.big ?? 0.5) * nr, rate: 1.3, pan });
  }
  // The king: each word a low bell; a seal opening a bright ring with a breath under it; what is thrown a hiss and a
  // ring of metal; what lands, metal on stone; his chains a run of small clicks; the Parting a rising wind, then the
  // deepest thing there is.
  function kingCue(o) {
    const at = t(), w = o.what, h = heardAt(o.p), pan = h.pan, nr = o.p ? 0.25 + 0.75 * h.near : 1, big = o.big ?? 0.5;
    if (w === 'word') { bell(at, [146.8, 130.8, 110][o.n] ?? 110, o.n === 2 ? 0.38 : 0.22, o.n === 2 ? 4.5 : 2.8, head); bell(at + 0.03, ([146.8, 130.8, 110][o.n] ?? 110) * 3, 0.05, 2, head); }
    else if (w === 'commit') { swoosh(at, 500, 2400, 1.0, 0.22, {}); clicks(at, 10, 0.09, 0.04, 0, 5200); }
    else if (w === 'gate') { if (!rateOk('kg:gate', isLite ? 0.08 : 0.04, at)) return; bell(at, 392 - 90 * Math.min(1.4, big), (0.1 + 0.12 * big) * nr, 1.6 + big, mix, pan); play('glint', { at, gain: (0.1 + 0.1 * big) * nr, rate: 1.5 - 0.5 * Math.min(1, big), pan }); }
    else if (w === 'fire') { if (!rateOk('kg:fire', isLite ? 0.07 : 0.04, at)) return; swoosh(at, 2600, 500, 0.22 + 0.2 * big, (0.16 + 0.2 * big) * nr, { pan }); play('shing', { at, gain: (0.12 + 0.16 * big) * nr, rate: 1.5 - 0.5 * big + 0.3 * Math.random(), pan }); }
    else if (w === 'clang') { if (!rateOk('kg:clang', isLite ? 0.07 : 0.04, at)) return; play('clang', { at, gain: (0.16 + 0.26 * big) * nr, rate: 1.7 - 0.6 * big + 0.4 * Math.random(), pan }); }
    else if (w === 'swing') { swoosh(at, 1400, 320, 0.3, (0.2 + 0.15 * big) * nr, { pan }); if (big > 0.8) play('slash', { at, gain: 0.35 * nr, rate: 0.9, pan }); }
    else if (w === 'pin') { play('glint', { at, gain: 0.26, rate: 1.1, to: head }); bell(at, 220, 0.2, 3, head); }
    else if (w === 'bang' || w === 'draw') { duck(at, 0.1, 0.8); boomAt(at, 0.9, 0, 2.6); play('shing', { at, gain: 0.5, rate: 0.7 }); play('clang', { at: at + 0.04, gain: 0.3, rate: 0.8 }); }
    else if (w === 'boom' || w === 'gone') {
      const b = Math.min(1.5, Math.max(0.3, big));
      if (b > 0.9) boomAt(at, (0.5 + 0.4 * b) * nr, pan, 1.4 + 1.4 * b); else play('boom', { at, gain: (0.35 + 0.45 * b) * nr, rate: 1.5 - 0.4 * b + 0.15 * Math.random(), pan, hills: 0.4 });
      play('clang', { at, gain: 0.2 * b * nr, rate: 0.9 + 0.3 * Math.random(), pan });
      if (b > 0.6) debris(0.22 * b * nr, pan);
    }
    else if (w === 'chain') { clicks(at, 16, 0.012, 0.16 * nr, pan, 3400); play('shing', { at, gain: 0.3 * nr, rate: 2, pan }); }
    else if (w === 'bound') { play('clang', { at, gain: 0.5, rate: 0.75, to: head }); clicks(at, 8, 0.03, 0.12, 0, 2600); }
    else if (w === 'break') { play('rockbreak', { at, gain: 0.4 * nr, rate: 1.6, pan }); play('glint', { at, gain: 0.3 * nr, rate: 0.8, pan }); clicks(at, 12, 0.02, 0.12 * nr, pan, 4200); }
    else if (w === 'step') swoosh(at, 700, 1800, 0.3, 0.2 * nr, { pan });
    else if (w === 'rise') swoosh(at, 300, 1200, 0.9, 0.3 * nr, { pan });
    else if (w === 'charge') { swoosh(at, 180, 2600, 3.0, 0.42, {}); bell(at, 73.4, 0.3, 4, mix); bell(at + 1.5, 110, 0.25, 3, mix); }
    else if (w === 'part') { duck(at, 0.05, 1.6); boomAt(at, 1.5, 0, 4.2); play('rockbreak', { at, gain: 0.55, rate: 0.7 }); play('shing', { at, gain: 0.5, rate: 0.5 }); debris(0.5, 0); }
    else if (w === 'land') thud(at, 0.5 * big * nr, 0.4, mix);
    else if (w === 'hurt') play('thump', { at, gain: 0.3 * big * nr, rate: 1.0, pan });
    else if (w === 'fall') { bell(at, 98, 0.3, 5, mix); play('glint', { at: at + 0.3, gain: 0.2, rate: 0.6 }); }
  }
  // The Penitent: each word a low bell with a breath of wood in it; a cane thrown, a whip: a hiss and a crack; what
  // comes up out of the ground, stone breaking and earth falling; his feeding, a dull blow and a held note; the
  // Thicket, a long rising creak, and then the ground.
  function briarCue(o) {
    const at = t(), w = o.what, h = heardAt(o.p), pan = h.pan, nr = o.p ? 0.25 + 0.75 * h.near : 1, big = o.big ?? 0.5;
    if (w === 'word') { bell(at, [123.5, 110, 82.4][o.n] ?? 82.4, o.n === 2 ? 0.36 : 0.22, o.n === 2 ? 4.5 : 2.8, head); clicks(at + 0.05, 3, 0.07, 0.05, 0, 900); }
    else if (w === 'commit') { swoosh(at, 200, 900, 1.1, 0.24, {}); play('quake', { at, gain: 0.3, rate: 1.2 }); }
    else if (w === 'dig') { if (!rateOk('br:dig', 0.06, at)) return; clicks(at, 4, 0.03, 0.07 * nr, pan, 700); }
    else if (w === 'tell') { swoosh(at, 500, 1500, 0.35, 0.14 * nr, { pan }); clicks(at, 5, 0.04, 0.06 * nr, pan, 1400); }
    else if (w === 'lash') { if (!rateOk('br:lash', 0.05, at)) return; swoosh(at, 3200, 600, 0.16 + 0.1 * big, (0.2 + 0.2 * big) * nr, { pan }); play('slash', { at: at + 0.08, gain: (0.2 + 0.25 * big) * nr, rate: 1.5 - 0.3 * big + 0.2 * Math.random(), pan }); }
    else if (w === 'swing') { swoosh(at, 1800, 500, 0.2, (0.16 + 0.12 * big) * nr, { pan }); }
    else if (w === 'sweep') { swoosh(at, 900, 300, 0.5, 0.3 * nr, { pan }); play('slash', { at: at + 0.1, gain: 0.3 * nr, rate: 0.8, pan }); }
    else if (w === 'hit') { play('thump', { at, gain: 0.4 * nr, rate: 1.2 + 0.2 * Math.random(), pan }); play('slash', { at, gain: 0.25 * nr, rate: 1.3, pan }); }
    else if (w === 'leap') { swoosh(at, 400, 1600, 0.4, 0.25 * nr, { pan }); thud(at, 0.25 * nr, 0.3, mix); }
    else if (w === 'erupt') { if (!rateOk('br:erupt', isLite ? 0.08 : 0.05, at)) return; const b = Math.min(1.5, Math.max(0.3, big)); play('rockbreak', { at, gain: (0.22 + 0.3 * b) * nr, rate: 1.4 - 0.4 * b + 0.2 * Math.random(), pan }); if (b > 0.9) { thud(at, 0.4 * b * nr, 0.5, mix); debris(0.2 * b * nr, pan); } }
    else if (w === 'slam') { const b = Math.min(1.5, Math.max(0.4, big)); thud(at, 0.6 * b * nr, 0.5, mix); play('rockbreak', { at, gain: 0.3 * b * nr, rate: 0.9 + 0.2 * Math.random(), pan }); play('thump', { at, gain: 0.5 * b * nr, rate: 0.7, pan }); if (b > 0.9) debris(0.18 * nr, pan); }
    else if (w === 'bound') { play('slash', { at, gain: 0.4, rate: 0.7, to: head }); clicks(at, 8, 0.02, 0.1, 0, 1800); }
    else if (w === 'feed') { duck(at, 0.1, 0.6); play('thump', { at, gain: 0.6, rate: 0.7, to: head }); bell(at, 61.7, 0.3, 3.5, mix); bell(at + 0.05, 185, 0.08, 2.5, mix); }
    else if (w === 'break') { play('rockbreak', { at, gain: 0.4 * nr, rate: 1.7, pan }); clicks(at, 12, 0.02, 0.12 * nr, pan, 2400); }
    else if (w === 'pin') { bell(at, 164.8, 0.2, 3, head); clicks(at, 6, 0.05, 0.08, 0, 1200); }
    else if (w === 'bang' || w === 'bloom') { duck(at, 0.1, 0.8); boomAt(at, 0.9, 0, 2.4); play('rockbreak', { at, gain: 0.45, rate: 0.8 }); debris(0.35, 0); }
    else if (w === 'charge') { swoosh(at, 120, 1400, 3.0, 0.4, {}); bell(at, 55, 0.3, 4.5, mix); bell(at + 1.6, 82.4, 0.22, 3, mix); play('quake', { at, gain: 0.35, rate: 0.8 }); }
    else if (w === 'land') thud(at, 0.45 * big * nr, 0.4, mix);
    else if (w === 'hurt') play('thump', { at, gain: 0.3 * big * nr, rate: 1.1, pan });
    else if (w === 'fall') { bell(at, 82.4, 0.3, 5, mix); bell(at + 0.6, 61.7, 0.25, 6, mix); }
    else if (w === 'gone') { swoosh(at, 1200, 300, 1.4, 0.2 * nr, { pan }); bell(at, 247, 0.1, 4, mix, pan); }
    else if (w === 'depart') { play('rockbreak', { at: at + 1.2, gain: 0.3 * nr, rate: 1.1, pan }); }
  }
  // Carmilla: each word a bell with a glint over it; her claws and her blade, a thin hiss; a needle, a small bright
  // note; what she is when she is mist, a breath; the Masquerade, a waltz of bells: a low one on the first beat of
  // each bar, two soft ones after it, and a slow tune over them, in a minor key.
  const WALTZ = [[220, 261.6, 329.6], [220, 261.6, 329.6], [174.6, 220, 261.6], [164.8, 207.7, 246.9], [220, 261.6, 329.6], [146.8, 174.6, 220], [164.8, 207.7, 246.9], [220, 261.6, 329.6]];
  const TUNE = [659.3, 0, 587.3, 523.3, 0, 493.9, 440, 523.3, 493.9, 415.3, 0, 493.9, 659.3, 0, 587.3, 698.5, 659.3, 587.3, 523.3, 493.9, 415.3, 440, 0, 0];
  // Carmilla's domain: her hall (the Masquerade, a closed room) and her Court (open, under the night). Nothing here
  // is a recording: all of it is made in code, and the one recording named (`glint`, under the hush) is the Shrine's
  // own and is only laid over it, if it is there.
  // The hush: the place's own air drawn down in three quarters of a second, before her first bell, and kept down
  // for as long as the domain stands: a falling breath, and one low note left. It takes down whatever air the place
  // has (`beds`: the wind, and the birds, the trees, the grass, the water, the mills, whichever place it is) by the
  // one gain they all pass through, and asks for nothing of any place by name. It is given back, over a few seconds
  // and not in one frame, when the hall is let go, unless the night is coming down in its place.
  // The hall being built: boards, dry and quick, running out from her feet and never a roll; twelve columns, each a
  // soft stone note with a knock of wood on it, coming up two at a time from either end of the ring and stepping up a scale,
  // so that the two runs end on one note where they meet; a hanging dropped, heavy, and its weight; the windows alight, a soft high
  // shimmer, and the moon's one low bell; the candles (five, or a score), a small flare and a thin note each.
  // The Court's coming: the night, a long low swell that takes the day's air with it; the rows of seats, three
  // risings, each a rumble, a creak and a settling; the watchers taking their seats, a wave of cloth and wood that
  // runs round; the light finding whoever plays, a rising breath and one soft bell.
  // Standing: the hall is a closed room: the murmur of a crowd, cloth, and steps, in a short dark echo; the Court is
  // the open air, the same crowd further off, the night's breath under it. A cheer comes from the side the blow fell.
  // Her dancers' feet are heard on each bar of the waltz while it is on.
  // The end: the windows going, a crack and a scatter of glass; the hangings falling; the candles going out, a wave
  // of small breaths; her mask, a crack and pieces of porcelain that bounce and lie still.
  // Her claws of blood: a wet tear where each stroke begins, and a slap and spatter where it strikes.
  const DOME = { air: 0.05, down: false, court: false, room: null, seen: -99, night: -99, at: { hush: -9, cheer: -9, glass: -9, sit: -9, rake: -9, splash: -9, wing: -9, fold: -9, whirl: -9 }, idle: 0, ret: 0, sn: { at: -9, c: 0, bell: -9 } };
  // Her `charge` where her hall is raised (a `hush` said within the last three seconds) is let be as loud as this much
  // of what it is elsewhere: it was 4 to 10 dB over everything the hall builds, and sat on its boards and columns and
  // hangings. 1 is as it was (the same numbers); 0.5 is six decibels down. Her charge anywhere else is not touched.
  const DOME_CHARGE = 0.5;
  // The `break` said at every end of her hall or her Court lets her room go, and the day's air is given back this many
  // seconds (of `update()`'s dt) after it, unless a `nightfall` comes in them (the Court come over a hall brought to half keeps its night, and
  // the air is not heard to come back between the two).
  // (counted on the `dt` that `update()` gives, which is real time and not the game's slowed time: the hall's break and the Court's
  // night are 1.2 s of hers apart, 6 s of ours when the game runs at a fifth, so the hold is long enough for that and no more)
  const DOME_HOLD = 6.5;
  // the climb of the columns: A minor, one note to a pair
  const COLUMNS = [110, 130.8, 146.8, 164.8, 196, 220];
  // the notes her glass is made of, high in A minor: A, C, D, E, G, A, C, E
  const GLASSF = [1760, 2093, 2349, 2637, 3136, 3520, 4186, 5274];
  const CANDLES = [659.3, 783.99, 880, 987.8, 1046.5];
  /** The place's air (every bed) drawn down to a trace, or let up to whatever it was; `delay`: a wait before it is given back. */
  function domeAir(down, over = 0.3, delay = 0) {
    const at = t();
    paramTarget.delete(bedsHall.gain);
    bedsHall.gain.cancelScheduledValues(at); DOME.ret = 0;
    bedsHall.gain.setTargetAtTime(down ? DOME.air : 1, at + delay, over / 3);
    DOME.down = down;
  }
  /** The hall's own echo: short, dark, a closed room of wood and cloth. Made once, when it is first wanted. */
  let hallIn = null;
  function domeHall() {
    if (hallIn) return hallIn;
    hallIn = G(1);
    if (isLite) {
      makeDelayRoom(hallIn, mix, { wet: 0.25, delays: [0.017, 0.029, 0.043], damp: 1350, fb: 0.44 });
      return hallIn;
    }
    const n = Math.floor(RATE * 1.2), b = ctx.createBuffer(2, n, RATE), c = ctx.createConvolver();
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let lp = 0;
      for (let i = 0; i < n; i++) { const s = i / RATE; lp += (0.12 + 0.3 * Math.exp(-s * 4)) * (R() * 2 - 1 - lp); d[i] = lp * Math.exp(-s * 5.6) * Math.min(1, s / 0.004); }
      for (let k = 0; k < 9; k++) d[Math.floor(RATE * (0.006 + 0.05 * R()))] += (R() < 0.5 ? -1 : 1) * (0.7 - 0.05 * k);
    }
    c.buffer = b; chain(hallIn, c, G(0.7), mix);
    return hallIn;
  }
  /** Where her domain's sounds go: the world, and its room: the hall's echo inside, the open air in the Court. */
  const domeSend = (node, wet = 0.3) => { node.connect(mix); chain(node, G(DOME.court ? wet * 0.7 : wet), DOME.court ? roomIn : domeHall()); return node; };
  /** Wood struck once: two tones not in tune with each other, and a tick. */
  function domeKnock(at, f, level, lasts, pan = 0, wet = 0.3) {
    const out = P(pan);
    for (const [k, g, d] of [[1, 1, 1], [2.31, 0.45, 0.4]]) { const o = O('sine', f * k), e = G(0); chain(o, e, out); env(e.gain, at, [[0, 0.0001], [0.003, level * g], [lasts * d, 0.0001]], true); o.start(at); o.stop(at + lasts * d + 0.05); }
    { const e = G(0); env(e.gain, at, [[0, level * 0.7], [0.012, 0.0001]], true); chain(noise('white', at, at + 0.02), F('bandpass', f * 4, 1.2), e, out); }
    domeSend(out, wet);
  }
  /** A breath that takes the shape of a voice: noise through two bands, swelling and falling, to the hall or the Court. */
  function domeVoice(at, lasts, level, from, to2, pan = 0, wet = 0.3) {
    const n = noise('pink', at, at + lasts + 0.1), a = F('bandpass', from, 5), b = F('bandpass', from * 2.4, 6), m = G(1), e = G(0);
    env(a.frequency, at, [[0, from], [lasts * 0.5, to2], [lasts, from * 0.9]], true); env(b.frequency, at, [[0, from * 2.4], [lasts, to2 * 2.2]], true);
    chain(n, a, m); chain(n, b, G(0.6), m);
    env(e.gain, at, [[0, 0.0001], [lasts * 0.3, level], [lasts * 0.7, level * 0.6], [lasts, 0.0001]], true);
    domeSend(chain(m, e, P(pan)), wet);
  }
  /** Seven seconds of a crowd's feet and cloth, written once, to go round: soft knocks on boards, and scuffs. */
  let stepsBuf = null;
  function domeSteps() {
    if (stepsBuf) return stepsBuf;
    const n = Math.floor(RATE * 7), b = ctx.createBuffer(1, n, RATE), d = b.getChannelData(0);
    for (let k = 0; k < 15; k++) {
      const s0 = Math.floor(RATE * (0.2 + 6.4 * R())), f = 70 + 80 * R(), lv = 0.3 + 0.5 * R();
      for (let i = 0; i < RATE * 0.12 && s0 + i < n; i++) { const x = i / RATE; d[s0 + i] += lv * Math.sin(6.2832 * f * x) * Math.exp(-x * 38) + lv * 0.4 * (R() * 2 - 1) * Math.exp(-x * 160); }
    }
    for (let k = 0; k < 10; k++) {
      const s0 = Math.floor(RATE * (0.2 + 6.2 * R())), len = Math.floor(RATE * (0.18 + 0.3 * R())), lv = 0.1 + 0.18 * R(); let lp = 0;
      for (let i = 0; i < len && s0 + i < n; i++) { const w = R() * 2 - 1; lp += 0.3 * (w - lp); d[s0 + i] += lv * (w - lp) * Math.sin(Math.PI * i / len) ** 2; }
    }
    let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]));
    const fade = Math.floor(RATE * 0.03);
    for (let i = 0; i < n; i++) d[i] *= (0.9 / (peak || 1)) * Math.min(1, i / fade, (n - i) / fade);
    stepsBuf = b;
    return b;
  }
  /** The standing room: a murmur, cloth and steps, on a bus of its own; gone over `over` seconds, and stopped. */
  function domeRoom(on, over = 1.8) {
    const at = t(), old = DOME.room;
    if (old) { DOME.room = null; old.bus.gain.cancelScheduledValues(at); old.bus.gain.setTargetAtTime(0, at, over / 3); for (const s of old.stuff) { try { s.stop(at + over * 2 + 0.1); } catch { /* ended */ } } }
    if (!on) return;
    const court = DOME.court, v = voice({ air: court ? 0.45 : 0 });
    if (!court) chain(v.out, G(0.35), domeHall()); else chain(v.out, G(0.3), hillsIn);
    // (a murmur: three small crowds, each noise through two moving vowels, each swelling and falling on its own)
    for (const [f1, f2, lv] of [[420, 1250, 0.07], [560, 1800, 0.06], [330, 2400, 0.05]]) {
      const n = noise('pink', at), a = F('bandpass', f1, 3), b = F('bandpass', f2, 4), g = G(lv), cut = F('lowpass', court ? 1500 : 3200, 0.6);
      chain(n, a, g); chain(n, b, G(0.6), g); chain(g, cut, v.bus); v.stuff.push(n);
      for (const r of [0.19 + 0.2 * R(), 0.43 + 0.3 * R()]) { const l = O('sine', r); chain(l, G(lv * 0.45), g.gain); l.start(at); v.stuff.push(l); }
    }
    // (cloth: a low rustle that is never still)
    { const n = noise('brown', at), g = G(0.1); chain(n, F('bandpass', 240, 0.6), g, v.bus); v.stuff.push(n); const l = O('sine', 0.27 + 0.2 * R()); chain(l, G(0.045), g.gain); l.start(at); v.stuff.push(l); }
    // (feet: the written seconds of them, round twice at rates a little apart, so that they never repeat together)
    for (const rate of [1, 0.93]) { const s = ctx.createBufferSource(), g = G(court ? 0.18 : 0.5); s.buffer = domeSteps(); s.loop = true; s.playbackRate.value = rate; chain(s, F('lowpass', court ? 600 : 1800, 0.6), g, v.bus); s.start(at, R() * 6); v.stuff.push(s); }
    // (the open air: the night's breath under the Court)
    if (court) { const n = noise('pink', at), g = G(0.03); chain(n, F('lowpass', 260, 0.7), g, v.bus); v.stuff.push(n); const l = O('sine', 0.09); chain(l, G(0.02), g.gain); l.start(at); v.stuff.push(l); }
    env(v.bus.gain, at, [[0, 0], [1.6, court ? 0.33 : 0.32]]);
    v.court = court; v.born = at; DOME.room = v;
  }
  /** Her domain let go at once: the room, the day's air back over `over` seconds, and what was learnt of where she is. */
  function domeEnd(over = 2.4) {
    domeRoom(false, over);
    if (DOME.down) domeAir(false, over);
    DOME.court = false; DOME.night = -99;
  }
  /** Every frame: a domain that has heard nothing of her for twenty seconds is not there (she was lost some way the cues do not tell). */
  /** Built when her ritual begins, not at the first board of her hall: its echo and the seven seconds of feet (the opening's heaviest frames). */
  function domeWarm() { domeHall(); }
  /** Whatever of her domain is left, if she has said nothing for twenty seconds of the game's own: its time (`dt` of `update()`, which a pause does not give) and not the card's. */
  function domeWatch(dt) {
    DOME.idle += dt;
    if (DOME.ret > 0 && (DOME.ret -= dt) <= 0) { DOME.ret = 0; if (DOME.down) domeAir(false, 2.4); }
    if ((DOME.down || DOME.room) && DOME.idle > 20) { domeEnd(2.5); DOME.idle = 0; }
  }
  function domeCue(w, o, at, pan, nr, big) {
    DOME.seen = at; DOME.idle = 0;
    const i = o.i ?? 0, n = Math.max(1, o.n ?? 1), u = n > 1 ? Math.min(1, i / (n - 1)) : 0;
    if (w === 'hush') {
      if (at - DOME.at.hush < 0.5) return true; DOME.at.hush = at;
      DOME.court = false; domeRoom(false, 0.3); domeAir(true, 0.75);
      // (the day drawn out of the place: air through a band that falls, and one low note that swells and goes)
      swoosh(at, 2200, 160, 0.8, 0.14, { rise: 0.12, air: 0.4 });
      { const os = O('sine', 55), e = G(0); chain(os, e, mix); swell(e.gain, at, 1.1, 0.09); os.start(at); os.stop(at + 1.2); }
      play('glint', { at, gain: 0.2, rate: 0.55, rev: true, low: 2000, shape: [[0, 0.05], [0.7, 1], [0.75, 0.001]] })?.stop(at + 0.8);
    }
    else if (w === 'boards') {
      // (the floor running out from her feet: knocks of dry wood, close and quick at first and then farther and lighter,
      // never in a row; and the slither of the boards laid)
      const N = isLite ? 7 : 13;
      for (let k = 0; k < N; k++) { const x = (k + 0.5 * R()) / N; domeKnock(at + 0.02 + 0.74 * x ** 0.85, 150 + 150 * x + 60 * R(), (0.08 - 0.04 * x) * (0.7 + 0.6 * R()), 0.1 + 0.07 * R(), (R() - 0.5) * 1.1, 0.35); }
      swoosh(at, 500, 1800, 0.8, 0.05, { q: 1, air: 0.2 });
      domeKnock(at + 0.8, 88, 0.1, 0.3, 0, 0.4);
    }
    else if (w === 'column') {
      // (a stone note and a knock of wood on it. The columns come up two at a time, from either end of the ring toward one
      // another, so the pitch is how many from its end a column is: the two of a pair are one note, the pairs step up a
      // scale, and the last pair, which meet, have one low bell; each is put where it stands, if it is given where)
      const half = Math.max(1, n / 2), step = Math.max(0, Math.min(i, n - 1 - i)), f = COLUMNS[Math.min(COLUMNS.length - 1, Math.floor(step * COLUMNS.length / half))];
      const p = o.p ? pan : (i < n / 2 ? -1 : 1) * 0.55 * (1 - step / half);
      const body = O('sine', f / 2), e = G(0), out = P(p); chain(body, e, out); env(e.gain, at, [[0, 0.0001], [0.006, 0.085], [0.45, 0.0001]], true); body.start(at); body.stop(at + 0.5);
      domeKnock(at, f, 0.05, 0.3, p, 0.3);
      if (n > 1 && i < n / 2 && step === Math.floor((n - 1) / 2)) bell(at + 0.04, 110, 0.09, 2.6, mix);
      domeSend(out, 0.3);
    }
    else if (w === 'drape') {
      // (heavy cloth let go: a brown rush down, the flutter in it, and its weight on the floor)
      swoosh(at, 1100, 220, 0.5, 0.17, { kind: 'brown', rise: 0.08, q: 0.7, air: 0.2 });
      swoosh(at, 420, 260, 0.45, 0.06, { q: 0.5, rise: 0.15, air: 0.2 });
      thud(at + 0.4, 0.14, 0.4, mix);
    }
    else if (w === 'window') {
      // (the glass coming alight: a few high notes of A minor, each a hair out of tune with itself, swelling slowly and
      // going slowly; and for the moon, one low bell: with `moon`, or `big` of 1, at once; said once with nothing, half a second
      // after, as the moon's pane comes alight after the first)
      for (const f of [1760, 2093, 2637, 3520]) for (const k of [1, 1.003]) { const o2 = O('sine', f * k), e = G(0), when = at + 0.2 * R(); chain(o2, e, mix); env(e.gain, when, [[0, 0.0001], [0.45, 0.0075], [2.2, 0.0001]], true); o2.start(when); o2.stop(when + 2.3); }
      if (o.moon || big >= 1) bell(at + 0.1, 110, 0.14, 3.6, mix);
      else if (o.i === undefined && o.n === undefined) bell(at + 0.55, 110, 0.14, 3.6, mix);
    }
    else if (w === 'candle') {
      // (a small flare and a thin note, stepping up through five notes with the lights; each the less the more lights there are
      // said, so that a score of them are one kindling and not a score of flares)
      const f = CANDLES[Math.min(CANDLES.length - 1, Math.floor(i * CANDLES.length / n))], p = o.p ? pan : -0.4 + 0.8 * u, e = G(0), k = n > 6 ? Math.sqrt(6 / n) : 1;
      env(e.gain, at, [[0, 0.0001], [0.012, 0.05 * k], [0.1, 0.0001]], true); domeSend(chain(noise('white', at, at + 0.12), F('bandpass', 3200, 1), e, P(p)), 0.2);
      bell(at + 0.01, f, 0.016 * k, 0.9, mix, p);
    }
    else if (w === 'nightfall') {
      // (the night: a long low swell of three notes a little apart and the dark of noise falling under them, the day's
      // air taken with it, and a far bell as it settles)
      DOME.court = true; DOME.night = at; domeAir(true, 2.5);
      for (const f of [55, 82.4, 110.3]) { const os = O('sine', f), e = G(0); chain(os, e, mix); swell(e.gain, at, 3.4, 0.045); os.start(at); os.stop(at + 3.5); }
      { const e = G(0), lp = F('lowpass', 400, 0.7); env(lp.frequency, at, [[0, 400], [3.2, 90]], true); swell(e.gain, at, 3.4, 0.08); send(chain(noise('brown', at, at + 3.5), lp, e), { air: 0.3, hills: 0.3 }); }
      swoosh(at, 3000, 300, 3, 0.04, { rise: 1.2, air: 0.4 });
      bell(at + 2.4, 110, 0.12, 5, mix);
    }
    else if (w === 'seats') {
      // (the rows rising, one after another: a rumble climbing, a creak of timber, and each settling)
      const rows = o.i === undefined ? [0, 1, 2] : [o.i];
      rows.forEach((r, k) => {
        const t0 = at + (o.i === undefined ? 0.28 * k : 0), lp = F('lowpass', 150 + 50 * r, 0.7), e = G(0), c = F('bandpass', 520 + 80 * r, 9), ce = G(0);
        env(lp.frequency, t0, [[0, 90], [0.45, 300]], true); swell(e.gain, t0, 0.5, 0.1);
        send(chain(noise('brown', t0, t0 + 0.55), lp, e), { air: 0.3, hills: 0.2 });
        env(c.frequency, t0, [[0, 520 + 80 * r], [0.45, 760 + 80 * r]], true); swell(ce.gain, t0, 0.5, 0.03);
        send(chain(noise('pink', t0, t0 + 0.55), c, ce), { air: 0.3 });
        thud(t0 + 0.42, 0.1, 0.35, mix);
      });
    }
    else if (w === 'sit') {
      // (the watchers sitting, a wave round the ring: cloth running from one side to the other, and the taps of wood)
      if (at - DOME.at.sit < 0.2) return true; DOME.at.sit = at;
      const lasts = 1.5, side = Math.max(0.3, Math.abs(o.side ?? 0.8)) * (o.side < 0 ? -1 : 1), p = P(0), band = F('bandpass', 500, 0.8), e = G(0);
      env(p.pan, at, [[0, -0.85 * side], [lasts, 0.85 * side]]); env(band.frequency, at, [[0, 500], [lasts, 1500]], true); swell(e.gain, at, lasts, 0.09);
      send(chain(noise('pink', at, at + lasts + 0.05), band, e, p), { air: 0.3 });
      for (let k = 0; k < 14; k++) { const x = R(); clicks(at + lasts * x, 1, 0, 0.03, side * (-0.85 + 1.7 * x), 800); }
    }
    else if (w === 'spot') {
      // (the light finding whoever plays: a breath rising to it, a soft lamp's weight, and one bell)
      swoosh(at, 500, 2600, 0.5, 0.08, { rise: 0.35, air: 0.3 });
      thud(at + 0.3, 0.1, 0.3, mix);
      bell(at + 0.3, 440, 0.07, 2.2, mix);
    }
    else if (w === 'room') {
      // (`on` says whether; `open` says the Court's air, whatever was said before it. A hall's end said a moment after the
      // Court's room began is not the Court's end, and one said after the night began leaves the night's air down: the
      // day is given back, over a few seconds and a moment after, only when nothing is coming down in its place)
      const on = o.on === undefined ? true : Boolean(o.on);
      if (on) { if (o.open || o.court) DOME.court = true; domeRoom(true, 1.8); }
      else if (!o.open && DOME.room?.court && at - DOME.room.born < 2) { /* the Court's room stands */ }
      else { domeRoom(false, 1.8); if (at - DOME.night > 8) { DOME.court = false; if (DOME.down) domeAir(false, 2.4, 1.5); } }
    }
    else if (w === 'cheer') {
      // (from the side the blow fell: voices rising in one breath, and hands, nearer and drier in the hall)
      if (at - DOME.at.cheer < 0.2) return true; DOME.at.cheer = at;
      const side = Math.max(-1, Math.min(1, o.side ?? 0)), p = side * 0.85, b = o.big ?? 0.7, lv = (0.55 + 0.5 * b) * (DOME.court ? 0.65 : 1);
      domeVoice(at, 1.1, 0.36 * lv, 520, 780, p, 0.4);
      domeVoice(at + 0.05, 1.0, 0.24 * lv, 400, 620, p * 0.8, 0.4);
      for (let k = 0; k < 16; k++) { const x = R() ** 0.8; clicks(at + 0.05 + 0.65 * x, 1, 0, (0.05 + 0.07 * R()) * lv, p + (R() - 0.5) * 0.4, 1200 + 1400 * R()); }
    }
    else if (w === 'glass') {
      // (the windows going. The hall says one for each pane, one after another from the one nearest her and round both ways,
      // `i` how far out from it (0 to 6, two a step but at the ends): the first is glass cracking and a scatter of it falling,
      // and each after it a lesser one, a few pieces and a short spray, its pieces' notes taken from A minor, high and
      // thin as her bells, and climbing with `i`, so that the wave is heard running off round the room and the twelve
      // are not twelve crashes but one breaking that travels, and the waltz is not drowned. `quiet`: the glass is let
      // fall from its frame and not thrown: no crack, a tick, fewer pieces, lower, over longer. With no `i` it is one
      // window alone, and said again within a third of a second it is half)
      const b = Math.min(1.5, Math.max(0.3, o.big ?? 1)), d = Math.min(6, Math.max(0, o.i ?? 0)), quiet = o.quiet ? 1 : 0;
      const k = (o.i === undefined ? (at - DOME.at.glass < 0.35 ? 0.5 : 1) : d === 0 ? 1 : 0.42 * (1 - 0.09 * d)) * (quiet ? 0.6 : 1), lead = d === 0 ? 1 : 0; DOME.at.glass = at;
      if (quiet) { const e = G(0); env(e.gain, at, [[0, 0.05 * b * k], [0.03, 0.0001]], true); domeSend(chain(noise('white', at, at + 0.05), F('bandpass', 3000, 1), e, P(pan)), 0.3); }
      else { const e = G(0); env(e.gain, at, [[0, (lead ? 0.12 : 0.08) * b * k], [0.025, 0.0001]], true); domeSend(chain(noise('white', at, at + 0.04), F('highpass', 2000, 0.7), shaper(2), e, P(pan)), 0.3); }
      const spread = (lead ? 1.3 : 0.7) * (quiet ? 1.4 : 1);
      if (roomFor(false)) {
        const gbus = G(1), gp = P(pan), gs = G(DOME.court ? 0.175 : 0.25), gtrash = [gbus, gp, gs];
        chain(gbus, gp, mix); chain(gp, gs, DOME.court ? roomIn : domeHall());
        let lastEnd = -1, lastO = null;
        for (let q = 0, N = Math.max(2, Math.round((lead ? 24 + 16 * b : 5 + 2 * b) * (quiet ? 0.7 : 1) * (o.i === undefined ? k : 1) * (isLite ? 0.4 : 1))); q < N; q++) {
          const x = R() ** 1.6, when = at + 0.03 + spread * x, f = GLASSF[Math.max(0, Math.min(GLASSF.length - 1, Math.floor(0.75 * d + 3.2 * R()) - 2 * quiet))] * (1 + 0.004 * (R() - 0.5)), lasts = 0.05 + 0.2 * R(), os = O('sine', f), e = G(0);
          chain(os, e, gbus); env(e.gain, when, [[0, 0.0001], [0.002, (0.04 + 0.08 * R()) * b * k * (1 - 0.7 * x)], [lasts, 0.0001]], true); os.start(when); os.stop(when + lasts + 0.05);
          track(os, [os, e]);
          if (when + lasts > lastEnd) { lastEnd = when + lasts; lastO = os; }
        }
        if (lastO) track(lastO, gtrash); else freeNodes(gtrash);
      }
      { const e = G(0), long = spread + 0.05; swell(e.gain, at, long, (lead ? 0.04 : 0.02) * b * k); domeSend(chain(noise('white', at, at + long + 0.05), F('highpass', 3500, 0.7), e), 0.3); }
    }
    else if (w === 'drapefall') {
      // (the hangings coming down: two folds of heavy cloth, and the floor taking each)
      swoosh(at, 900, 120, 1.2, 0.22, { kind: 'brown', rise: 0.2, q: 0.7, air: 0.2 });
      swoosh(at + 0.5, 700, 110, 0.7, 0.16, { kind: 'brown', rise: 0.12, q: 0.7, air: 0.2 });
      swoosh(at, 420, 240, 1.1, 0.06, { q: 0.5, rise: 0.4, air: 0.2 });
      thud(at + 0.55, 0.15, 0.5, mix); thud(at + 1.05, 0.19, 0.7, mix);
    }
    else if (w === 'snuff') {
      // (a candle put out: a small breath, and a thin note falling. Said one by one through the hall's standing, each is
      // by its own `i` of `n`, a little lower as the room darkens; at the end they go in a wave from where she was, `i`
      // then being the light's place and not its turn, so within a run (each less than six tenths of a second after the
      // last) the notes fall by the order they go. The last, a low note as the dark closes: the one that makes `n` of a
      // run, or `i` of `n - 1` alone; and never twice within three seconds)
      const run = at - DOME.sn.at < 0.6; DOME.sn.c = run ? DOME.sn.c + 1 : 0; DOME.sn.at = at;
      const idx = run ? DOME.sn.c : i, p = o.p ? pan : -0.7 + 1.4 * u, e = G(0), band = F('bandpass', 2400, 1), k = n > 6 ? Math.sqrt(6 / n) : 1;
      env(band.frequency, at, [[0, 2400], [0.09, 700]], true); env(e.gain, at, [[0, 0.0001], [0.01, 0.05 * k], [0.09, 0.0001]], true); domeSend(chain(noise('white', at, at + 0.12), band, e, P(p)), 0.2);
      { const os = O('sine', 1046.5 * 0.94 ** idx), g = G(0); chain(os, g, P(p), mix); env(g.gain, at, [[0, 0.0001], [0.01, 0.012 * k], [0.3, 0.0001]], true); os.start(at); os.stop(at + 0.35); }
      if (n > 1 && (run ? DOME.sn.c === n - 1 : i === n - 1) && at - DOME.sn.bell > 3) { DOME.sn.bell = at; bell(at + 0.08, 82.4, 0.065, 3.5, mix); }
    }
    else if (w === 'porcelain') {
      // (her mask: a crack, and pieces of it bouncing, nearer and nearer one another, and lying still; a low note under it)
      clicks(at, 1, 0, 0.3, 0, 2600);
      { const e = G(0); env(e.gain, at, [[0, 0.18], [0.03, 0.0001]], true); domeSend(chain(noise('white', at, at + 0.05), F('bandpass', 2400, 1), shaper(2), e), 0.3); }
      let when = at + 0.06;
      for (let k = 0; k < 9; k++) {
        const f = 1900 + 1700 * R(), lv = 0.07 * 0.85 ** k, lasts = 0.09 + 0.16 * R(), out = P((R() - 0.5) * 1.2);
        for (const [m, g, d] of [[1, 1, 1], [2.3, 0.4, 0.5], [4.1, 0.2, 0.3]]) { const os = O('sine', f * m), e = G(0); chain(os, e, out); env(e.gain, when, [[0, 0.0001], [0.002, lv * g], [lasts * d, 0.0001]], true); os.start(when); os.stop(when + lasts * d + 0.05); }
        domeSend(out, 0.25);
        when += 0.14 * 0.78 ** k;
      }
      clicks(when + 0.05, 3, 0.07, 0.03, 0, 2800);
      bell(at + 0.1, 164.8, 0.1, 3.2, mix);
    }
    else if (w === 'rake') {
      // (a wet tear where each stroke of her claws begins: noise through a band that falls, its level cut into ragged
      // pieces some seventy times a second, and a few wet smacks; her turn is longer, lower, and heavier)
      if (at - DOME.at.rake < 0.08) return true; DOME.at.rake = at;
      const b = Math.max(0.3, Math.min(1.5, o.big ?? 0.5)), lasts = 0.2 + 0.28 * b, lv = (0.2 + 0.1 * b) * nr;
      const band = F('bandpass', 2600 - 600 * b, 0.8), m = G(0.5), e = G(0), sq = O('square', 70 + 40 * R());
      env(band.frequency, at, [[0, 2600 - 600 * b], [lasts, 700]], true); env(e.gain, at, [[0, 0.0001], [0.02, lv], [lasts, 0.0001]], true);
      chain(sq, G(0.5), m.gain); sq.start(at); sq.stop(at + lasts + 0.05);
      send(chain(noise('pink', at, at + lasts + 0.05), band, m, e, P(pan)), { air: 0.25 });
      clicks(at + 0.02, 4, 0.025, 0.035 * nr, pan, 700);
      if (b > 0.8) thud(at + 0.03, 0.08 * nr, 0.25, mix);
    }
    else if (w === 'splash') {
      // (blood striking: a wet slap, its weight, and the spatter after it, each drop a small note and a tick)
      if (at - DOME.at.splash < 0.05) return true; DOME.at.splash = at;
      const b = Math.max(0.4, Math.min(1.5, o.big ?? 0.6)), e = G(0), lp = F('lowpass', 2200, 0.7);
      env(e.gain, at, [[0, 0.0001], [0.004, 0.24 * b * nr], [0.09, 0.0001]], true);
      send(chain(noise('pink', at, at + 0.1), lp, shaper(1.5), e, P(pan)), { air: 0.3 });
      thud(at, 0.3 * b * nr, 0.3, mix);
      for (let k = 0, N = Math.round(isLite ? 3 + 4 * b : 6 + 8 * b); k < N; k++) {
        const when = at + 0.05 + 0.5 * R() ** 1.4, os = O('sine', 500 + 700 * R()), g = G(0), pp = pan + (R() - 0.5) * 0.4;
        chain(os, g, P(pp), mix); env(g.gain, when, [[0, 0.0001], [0.003, 0.025 * nr], [0.03, 0.0001]], true); os.start(when); os.stop(when + 0.05);
        clicks(when, 1, 0, 0.02 * nr, pp, 1800);
      }
    }
    else if (w === 'unfurl') {
      // (her wings out of her back in a seventh of a second: a dry rush of air through a band that rises, a crack where the
      // skin comes taut, and the soft weight of cloth. Hers is cloth and air, and no note)
      swoosh(at, 500, 2600, 0.2, 0.22 * nr, { pan, rise: 0.12, q: 1, air: 0.3 });
      clicks(at + 0.13, 2, 0.025, 0.1 * nr, pan, 1500);
      thud(at + 0.14, 0.05 * nr, 0.22, mix);
    }
    else if (w === 'wing') {
      // (one stroke of the wings: the air pushed away, brown and heavy, a snap of skin, and a little of the way back up)
      if (at - DOME.at.wing < 0.1) return true; DOME.at.wing = at;
      swoosh(at, 900, 150, 0.26, 0.3 * nr, { kind: 'brown', pan, rise: 0.06, q: 0.8, air: 0.3 });
      clicks(at + 0.01, 1, 0, 0.12 * nr, pan, 1800);
      thud(at + 0.03, 0.12 * nr, 0.3, mix);
      swoosh(at + 0.12, 300, 700, 0.18, 0.08 * nr, { pan, rise: 0.1 });
    }
    else if (w === 'whirl') {
      // (her turning, and what she throws about her: two passes of air, one each side of her, the second falling; with `big`
      // of 0.9 and more (the throw) a third, and one low bell of her key under it; lighter and shorter for the ring)
      if (at - DOME.at.whirl < 0.15) return true; DOME.at.whirl = at;
      const b = Math.min(1.5, Math.max(0.3, o.big ?? 1)), left = Math.max(-1, pan - 0.7), right = Math.min(1, pan + 0.7);
      swoosh(at, 500, 1700, 0.16, 0.16 * b * nr, { pan: left, rise: 0.09, air: 0.3 });
      swoosh(at + 0.1, 1700, 450, 0.2 + 0.04 * b, 0.2 * b * nr, { pan: right, rise: 0.07, q: 1.1, air: 0.3 });
      if (b >= 0.9) { swoosh(at + 0.2, 600, 1500, 0.2, 0.12 * b * nr, { pan: left * 0.6, rise: 0.1, air: 0.3 }); bell(at, 110, 0.07 * b, 1.8, mix, pan); }
    }
    else if (w === 'stoop') {
      // (the dive: a long fall of air through a band that drops, a low breath under it; that she lands is `land`'s)
      swoosh(at, 3000, 350, 0.5, 0.24 * nr, { pan, rise: 0.12, q: 1.2, air: 0.4 });
      swoosh(at + 0.05, 500, 120, 0.5, 0.14 * nr, { kind: 'brown', pan, rise: 0.2, q: 0.7 });
    }
    else if (w === 'fold') {
      // (the wings folded away in a fifth of a second: cloth falling in on itself, and its small weight)
      if (at - DOME.at.fold < 0.1) return true; DOME.at.fold = at;
      swoosh(at, 1400, 280, 0.26, 0.12 * nr, { kind: 'brown', pan, rise: 0.05, q: 0.6, air: 0.2 });
      clicks(at + 0.18, 1, 0, 0.05 * nr, pan, 1200);
      thud(at + 0.2, 0.05 * nr, 0.2, mix);
    }
    else if (w === 'fight') {
      // (her coming is over and the fight is whoever plays's: said by her once, as the eye is given back: one low note of
      // her key, and a fifth over it a little after, each let ring, and a thin breath falling; small, a note to say "now")
      bell(at, 110, 0.1, 2.6, mix); bell(at + 0.16, 164.8, 0.05, 2.0, mix, 0.1);
      swoosh(at, 1800, 500, 0.5, 0.04, { air: 0.3 });
    }
    // (what ends her: the room let go with it, the day's air given back at once; a new fight begins with none of it left over)
    else if (w === 'break') {
      // (an end of her hall or her Court: the room is let go, and the day's air is given back DOME_HOLD seconds after, over a
      // few more, unless a `nightfall` comes before: it takes the pending return back. The old ladder gives the sound of it)
      if (DOME.room || DOME.down) { domeRoom(false, 1.8); DOME.court = false; DOME.night = -99; DOME.ret = DOME_HOLD; }
      return false;
    }
    else if (w === 'fall' || w === 'gone' || w === 'depart' || w === 'fizzle' || w === 'begin') { domeEnd(w === 'begin' || w === 'fizzle' ? 0.5 : 2.4); if (w === 'begin') domeWarm(); return false; }
    // (her chant ends and the hall is soon to come: the seven seconds of feet are baked now, not in the opening's heaviest frame)
    else if (w === 'commit') { domeSteps(); return false; }
    else return false;
    return true;
  }
  function carmillaCue(o) {
    const at = t(), w = o.what, h = heardAt(o.p), pan = h.pan, nr = o.p ? 0.25 + 0.75 * h.near : 1, big = o.big ?? 0.5;
    if (domeCue(w, o, at, pan, nr, big)) return;
    if (w === 'word') { bell(at, [146.8, 130.8, 98][o.n] ?? 98, o.n === 2 ? 0.36 : 0.22, o.n === 2 ? 4.5 : 2.8, head); play('glint', { at: at + 0.04, gain: 0.12, rate: 0.8 + 0.1 * o.n }); }
    else if (w === 'commit') { swoosh(at, 240, 1100, 1.1, 0.22, {}); bell(at, 73.4, 0.25, 3.5, mix); }
    else if (w === 'charge') { const ck = at - DOME.at.hush < 3 ? DOME_CHARGE : 1; swoosh(at, 140, 1500, 2.4, 0.3 * ck, {}); bell(at, 55, 0.28 * ck, 4.5, mix); bell(at + 1.2, 82.4, 0.2 * ck, 3, mix); }
    else if (w === 'charge2') { swoosh(at, 300, 1700, 0.9, 0.2 * nr, { pan }); bell(at, 196, 0.12, 2, mix, pan); }
    else if (w === 'rise') { swoosh(at, 200, 900, 1.6, 0.22 * nr, { pan }); }
    else if (w === 'tell') { swoosh(at, 700, 1900, 0.3, 0.12 * nr, { pan }); play('glint', { at, gain: 0.14 * nr, rate: 1.3, pan }); }
    else if (w === 'pin') { bell(at, 196, 0.18, 2.6, head); play('glint', { at, gain: 0.16, rate: 1.0 }); }
    else if (w === 'swing') { if (!rateOk('cm:swing', 0.05, at)) return; swoosh(at, 2400, 700, 0.16 + 0.08 * big, (0.14 + 0.14 * big) * nr, { pan }); }
    else if (w === 'lunge') { swoosh(at, 3000, 500, 0.3, 0.3 * nr, { pan }); play('slash', { at: at + 0.05, gain: 0.3 * nr, rate: 1.4, pan }); }
    else if (w === 'crescent') { swoosh(at, 1400, 300, 0.7, 0.3 * nr, { pan }); play('slash', { at, gain: 0.34 * nr, rate: 0.75, pan }); }
    else if (w === 'needle') { if (!rateOk('cm:needle', isLite ? 0.07 : 0.04, at)) return; play('glint', { at, gain: (0.08 + 0.14 * big) * nr, rate: 1.5 + 0.5 * Math.random(), pan }); if (big > 0.4) swoosh(at, 3600, 1200, 0.14, 0.12 * nr, { pan }); }
    else if (w === 'spear') { if (!rateOk('cm:spear', isLite ? 0.07 : 0.04, at)) return; thud(at, 0.3 * nr, 0.3, mix); play('slash', { at, gain: 0.22 * nr, rate: 1.1 + 0.3 * Math.random(), pan }); }
    else if (w === 'hit') { play('thump', { at, gain: (0.24 + 0.2 * big) * nr, rate: 1.3 + 0.2 * Math.random(), pan }); play('slash', { at, gain: 0.2 * nr, rate: 1.5, pan }); }
    else if (w === 'mist') { swoosh(at, 900, 250, 0.5, (0.1 + 0.12 * big) * nr, { pan }); }
    else if (w === 'pop') { swoosh(at, 1500, 400, 0.3, 0.14 * nr, { pan }); clicks(at, 5, 0.03, 0.06 * nr, pan, 2200); }
    else if (w === 'draw') { play('shing', { at, gain: 0.16 * nr, rate: 1.5 + 0.2 * Math.random(), pan }); }
    else if (w === 'feed') { duck(at, 0.1, 0.6); play('thump', { at, gain: 0.55, rate: 0.75, to: head }); bell(at, 65.4, 0.28, 3.5, mix); bell(at + 0.05, 196, 0.08, 2.5, mix); }
    else if (w === 'bloom' || w === 'bang') { duck(at, 0.1, 0.8); boomAt(at, 0.8, 0, 2.2); play('shing', { at, gain: 0.4, rate: 0.6 }); bell(at, 98, 0.3, 4, mix); }
    else if (w === 'unmask') { play('crack', { at, gain: 0.5, rate: 1.5 }); play('clang', { at, gain: 0.25, rate: 1.7 }); play('shing', { at, gain: 0.4, rate: 0.9 }); clicks(at, 14, 0.02, 0.14, 0, 3200); }
    else if (w === 'break') { swoosh(at, 1800, 200, 1.4, 0.28, {}); bell(at, 110, 0.22, 4, mix); }
    else if (w === 'applause') { for (let k = 0; k < (isLite ? 3 : 5); k++) clicks(at + k * 0.11, isLite ? 4 : 9, 0.012 + 0.006 * k, 0.05, (k % 2 ? 0.6 : -0.6), 1500 + 400 * k); }
    else if (w === 'bow') { bell(at, 220, 0.14, 3, mix, pan); bell(at + 0.3, 164.8, 0.14, 4, mix, pan); }
    else if (w === 'waltz') {
      // (one bar of it: the low bell, the two after; and the three notes of the tune that fall in it. `rate`, from the
      // one who says it: how much quicker the bar is (1 or none: as it was); the beat is cut by it, and so is how long
      // each bell is let ring, by its root. Every second of it is the sound card's, never the game's: a slowed moment
      // moves nothing. And when her room stands, her dancers' feet, on the first beat, and lightly on the two after)
      const rate = typeof o.rate === 'number' && o.rate > 0 ? Math.min(2.5, Math.max(0.5, o.rate)) : 1, hold = 1 / Math.sqrt(rate);
      const beat = 0.36 / rate, bar = Math.max(0, o.bar ?? 0), ch = WALTZ[bar % WALTZ.length];
      // (the bells are music, and her boss's own track plays through her domain: they are heard only with DOMAIN_MUSIC; the dancers' feet below are sound and stay)
      if (DOMAIN_MUSIC) { bell(at, ch[0] / 2, 0.16, 1.6 * hold, mix); bell(at + beat, ch[1], 0.05, 0.9 * hold, mix, -0.3); bell(at + beat * 2, ch[2], 0.05, 0.9 * hold, mix, 0.3); }
      if (DOMAIN_MUSIC) for (let k = 0; k < 3; k++) { const f = TUNE[(bar * 3 + k) % TUNE.length]; if (f) bell(at + beat * k, f, 0.075, 1.5 * hold, mix, 0.15 * Math.sin(bar + k)); }
      if (DOME.room) { thud(at + 0.005, 0.07, 0.18, mix); thud(at + beat, 0.02, 0.12, mix); thud(at + beat * 2, 0.02, 0.12, mix); }
    }
    else if (w === 'land') thud(at, 0.35 * big * nr, 0.4, mix);
    else if (w === 'hurt') play('thump', { at, gain: 0.3 * big * nr, rate: 1.2, pan });
    else if (w === 'fall') { bell(at, 98, 0.3, 5, mix); bell(at + 0.6, 73.4, 0.25, 6, mix); }
    else if (w === 'gone') { swoosh(at, 1400, 300, 1.4, 0.22 * nr, { pan }); clicks(at, 16, 0.04, 0.08 * nr, pan, 2600); }
    else if (w === 'depart') { swoosh(at + 1.3, 900, 250, 0.6, 0.16 * nr, { pan }); }
  }
  function mahoragaCue(o) {
    const at = t(), w = o.what, h = heardAt(o.p), pan = h.pan, nr = o.p ? 0.25 + 0.75 * h.near : 1;
    if (w === 'begin') { mhEnd(0.1); mh = mhDrone(at, o.wild !== false); }
    else if (w === 'word') {
      const last = o.n === 3;
      bell(at, last ? 55 : [98, 87.3, 73.4][o.n] ?? 98, last ? 0.5 : 0.3, last ? 6 : 4, head);
      voiceBreath(at + 0.02, last ? 1.4 : 0.9 + 0.25 * o.n, last ? 0.5 : 0.3, last ? 300 : 420, last ? 700 : 950);
      if (last) { thud(at, 0.7, 1.6, head); }
      if (mh) mh.bus.gain.setTargetAtTime((o.wild === false ? 0.25 : 0.5) + 0.08 * (o.n + 1), at, 0.3);
    }
    else if (w === 'fizzle') mhEnd(0.9);
    else if (w === 'commit') {
      if (o.wild === false) { mhEnd(2.5); return; }
      // (the shadow running out: a long tearing exhale of the ground, and a cluster of low notes climbing in it)
      const n = noise('brown', at, at + 5), bp = F('bandpass', 90, 0.8), e = G(0); env(bp.frequency, at, [[0, 70], [4.8, 260]], true); env(e.gain, at, [[0, 0.0001], [0.6, 0.6], [4.5, 0.8], [5, 0.0001]], true);
      send(chain(n, bp, shaper(1.6), e), { air: 0.5, hills: 0.6 });
      for (const f of [110, 116.5, 130.8, 146.8]) { const os = O('sawtooth', f * 0.5), lp = F('lowpass', 300, 0.7), g = G(0); env(os.frequency, at, [[0, f * 0.5], [5, f * 0.62]], true); env(g.gain, at, [[0, 0.0001], [4.6, 0.05], [5.05, 0.0001]], true); chain(os, lp, g, mix); os.start(at); os.stop(at + 5.1); }
      play('quake', { at, gain: 0.6, rate: 0.7, hills: 0.4 });
    }
    else if (w === 'wheel') { bell(at, 220, 0.1, 5, mix, pan); clicks(at + 0.2, 6, 0.09, 0.12, pan, 3000); const n = noise('white', at, at + 1.3), e = G(0); env(e.gain, at, [[0, 0.0001], [1.1, 0.14], [1.25, 0.0001]], true); send(chain(n, F('highpass', 4000, 0.5), e, P(pan)), { air: 0.6 }); }
    else if (w === 'turn') clank(at, (o.first ? 1.2 : 1) * Math.max(0.55, nr), pan);
    else if (w === 'analyse') { const n = Math.max(3, Math.floor((o.dur ?? 1) / 0.16)); for (let i = 0; i < n; i++) clicks(at + i * 0.16 * (1 - i / (n * 3)), 1, 0, 0.06 + 0.06 * (i / n), pan, 3200 + 600 * (i / n)); }
    else if (w === 'rise') {
      const os = O('sawtooth', 38), lp = F('lowpass', 160, 1.2), e = G(0); env(os.frequency, at, [[0, 33], [2.3, 46]], true); env(e.gain, at, [[0, 0.0001], [0.5, 0.35], [2.1, 0.45], [2.4, 0.0001]], true); chain(os, lp, shaper(2), e, P(pan)); send(e, { air: 0.4, hills: 0.5 }); os.start(at); os.stop(at + 2.5);
      for (let i = 0, cnt = isLite ? 8 : 16; i < cnt; i++) { const when = at + 2.4 * R(), n2 = noise('brown', when, when + 0.08), bp2 = F('bandpass', 500 + 900 * R(), 3), e2 = G(0), pn2 = P(pan + (R() - 0.5) * 0.4), tr2 = [n2, bp2, e2, pn2]; env(e2.gain, when, [[0, 0.18 * R()], [0.06, 0.0001]], true); send(chain(n2, bp2, e2, pn2), { air: 0.3 }, tr2); track(n2, tr2); }
    }
    else if (w === 'hush') {
      // the world taken away, all at once; a thin tone left in the ears
      duck(at, 0.02, 1.9); mhEnd(0.15);
      const os = O('sine', 3520), e = G(0); env(e.gain, at, [[0, 0.0001], [0.3, 0.012], [1.8, 0.008], [1.9, 0.0001]], true); chain(os, e, ringing); os.start(at); os.stop(at + 2);
    }
    else if (w === 'arrive') { boomAt(at, 1.25, pan, 4); debris(1, pan); clank(at + 0.05, 0.6, pan); }
    else if (w === 'step') {
      const lvl = (o.w ?? 1) * (0.25 + 0.75 * h.near);
      thud(at, 0.55 * lvl, 0.42, mix);
      const sub = O('sine', 44), sg = G(0); chain(sub, sg, mix); env(sg.gain, at, [[0, 0.0001], [0.01, 0.35 * lvl], [0.35, 0.0001]], true); sub.start(at); sub.stop(at + 0.4);
      play(o.wet ? 'lake' : 'landstep', { at, gain: 0.5 * lvl, rate: 0.6, pan, air: 0.2 });
      if (o.wet) { const n = noise('pink', at, at + 0.5), e = G(0); env(e.gain, at, [[0, 0.3 * lvl], [0.45, 0.0001]], true); send(chain(n, F('bandpass', 900, 0.8), e, P(pan)), { air: 0.3 }); }
    }
    else if (w === 'swing') { const b = o.big ?? 0.6; swoosh(at, 420, 85, 0.5 + 0.2 * b, (0.35 + 0.4 * b) * nr, { pan, kind: 'brown', air: 0.35 }); swoosh(at + 0.05, 1800, 500, 0.35, 0.1 * b * nr, { pan }); play('swoosh', { at, gain: 0.6 * b * nr, rate: 0.55, pan }); }
    else if (w === 'impact' || w === 'land' || w === 'rockHit') { const b = o.big ?? 1; boomAt(at, (0.55 + 0.45 * b) * nr, pan, 1.6 + 1.6 * b); debris(0.4 + 0.5 * b * nr, pan); }
    else if (w === 'crash') { debris(0.5 * (o.big ?? 1) * nr, pan); thud(at, 0.4 * nr, 0.5, mix); play('rockbreak', { at, gain: 0.6 * nr, rate: 0.8, pan }); }
    else if (w === 'hurt') { thud(at, 0.35 + 0.4 * (o.big ?? 0.3), 0.5, mix); play('struck', { at, gain: 0.4 * nr, rate: 0.6, pan }); }
    else if (w === 'stagger') thud(at, 0.5, 0.8, mix);
    else if (w === 'jump') { thud(at, 0.6 * nr, 0.6, mix); swoosh(at, 300, 900, 0.6, 0.25 * nr, { pan, kind: 'brown' }); }
    else if (w === 'leap') thud(at, 0.25 * nr, 0.4, mix);
    else if (w === 'tear') { const n = noise('brown', at, at + 0.9), bp = F('bandpass', 180, 1.5), e = G(0); env(e.gain, at, [[0, 0.0001], [0.1, 0.7 * nr], [0.85, 0.0001]], true); send(chain(n, bp, shaper(3), e, P(pan)), { air: 0.3 }); play('rockup', { at, gain: 0.8 * nr, rate: 0.7, pan }); }
    // (the wheel's second notch: the ratchet and the iron again, less of it)
    else if (w === 'notch') clank(at, 0.5 * Math.max(0.55, nr), pan, 0.8);
    // (his arms brought across him; what he turns aside with the flat of the blade; and what he takes hold of)
    else if (w === 'guard') { swoosh(at, 500, 160, 0.25, 0.2 * nr, { pan, kind: 'brown' }); clicks(at + 0.1, 1, 0, 0.25 * nr, pan, 1400); }
    else if (w === 'deflect') { steel(at, 1318, 0.1 * nr, 0.9, mix); swoosh(at, 2200, 420, 0.25, 0.25 * nr, { pan }); thud(at, 0.3 * nr, 0.3, mix); play('shing', { at, gain: 0.5 * nr, pan }); }
    else if (w === 'burst') { thud(at, 0.75 * nr, 0.5, mix); swoosh(at, 240, 1100, 0.5, 0.45 * nr, { pan, kind: 'brown', air: 0.3 }); debris(0.25 * nr, pan); }
    else if (w === 'plant') { thud(at, 0.7 * nr, 0.6, mix); debris(0.3 * nr, pan); }
    else if (w === 'seize') { thud(at, 0.7, 0.4, mix); clicks(at, 2, 0.03, 0.4, pan, 1100); play('struck', { at, gain: 0.6, rate: 0.6, pan }); }
    // (a piece broken out of him: a dry crack, and crumbs of it)
    else if (w === 'break') { clicks(at, 1, 0, 0.7 * nr, pan, 1200); clicks(at + 0.03, 4, 0.035, 0.22 * nr, pan, 2000); thud(at, 0.35 * nr, 0.35, mix); play('rockbreak', { at, gain: 0.4 * nr, rate: 1.25, pan }); }
    // (his forearm taken off: the air cut, a heavy crack, and the weight of it gone)
    else if (w === 'sever') { swoosh(at, 2600, 300, 0.3, 0.3 * nr, { pan }); clicks(at + 0.03, 3, 0.02, 0.9 * nr, pan, 900); thud(at + 0.03, 0.8 * nr, 0.7, mix); play('rockbreak', { at: at + 0.03, gain: 0.7 * nr, rate: 0.7, pan }); }
    // (mended, under the wheel's clank: the cracking of him run backward, rising, and shut)
    else if (w === 'mend') {
      const b = o.big ?? 0.5, n = noise('pink', at + 0.15, at + 1.1), bp = F('bandpass', 400, 2.2), e = G(0);
      env(bp.frequency, at + 0.15, [[0, 350], [0.85, 2600]], true); env(e.gain, at + 0.15, [[0, 0.0001], [0.75, (0.12 + 0.2 * b) * nr], [0.9, 0.0001]], true); send(chain(n, bp, e, P(pan)), { air: 0.4 });
      for (let i = 0; i < 12; i++) clicks(at + 0.2 + 0.8 * Math.sqrt(i / 12), 1, 0, (0.06 + 0.02 * i) * (0.5 + b) * nr, pan, 1500 + 180 * i);
      thud(at + 1.05, 0.3 * b * nr, 0.3, mix);
    }
    else if (w === 'throw') swoosh(at, 260, 120, 0.7, 0.4 * nr, { pan, kind: 'brown' });
    else if (w === 'cut') {
      // the world cut: a ringing too high for iron, a crack, and the sheet tearing outward and away
      steel(at, 2349, 0.06, 2.2, head); steel(at, 1174.7, 0.05, 1.6, head);
      { const c = noise('white', at, at + 0.1), e = G(0); env(e.gain, at, [[0, 0.9], [0.09, 0.0001]], true); chain(c, F('highpass', 2500, 0.7), shaper(2), e, head); }
      swoosh(at + 0.03, 3000, 220, 1.5, 0.45, { rise: 0.02, air: 0.6 }); boomAt(at + 0.1, 0.7, pan, 2.4); play('slash', { at, gain: 0.9, rate: 0.7 }); play('cuthit', { at: at + 0.12, gain: 0.8, rate: 0.6 });
    }
    else if (w === 'parried') { steel(at, 1661, 0.12, 1.2, mix); clank(at, 0.5, pan); swoosh(at, 2000, 300, 0.4, 0.3, { pan }); play('shing', { at, gain: 0.7, pan }); }
    else if (w === 'howl') voiceBreath(at, 1.4, 0.35 * nr, 160, 260, pan);
    else if (w === 'hurtYou') { const b = o.big ?? 0.5; thud(at, 0.5 + 0.5 * b, 0.6, head); play('struck', { at, gain: 0.6 * b + 0.2, rate: 0.7, to: head }); }
    else if (w === 'felled') { duck(at, 0.15, 1.6); thud(at, 1.0, 1.4, head); const os = O('sine', 3300), e = G(0); env(e.gain, at, [[0, 0.0001], [0.05, 0.05], [3.4, 0.0001]], true); chain(os, e, ringing); os.start(at); os.stop(at + 3.5); play('struck', { at, gain: 0.9, rate: 0.5, to: head }); }
    else if (w === 'void' || w === 'sink' || w === 'depart' || w === 'dissolve') {
      const os = O('sine', 110), e = G(0); env(os.frequency, at, [[0, 110], [3, 41]], true); env(e.gain, at, [[0, 0.0001], [0.6, 0.18], [3, 0.0001]], true); chain(os, e, P(pan)); send(e, { air: 0.5, hills: 0.5 }); os.start(at); os.stop(at + 3.1);
      const n = noise('brown', at, at + 3), e2 = G(0); env(e2.gain, at, [[0, 0.0001], [1.5, 0.3 * nr], [3, 0.0001]], true); send(chain(n, F('lowpass', 300, 0.7), e2, P(pan)), { air: 0.4 });
    }
    else if (w === 'fall') { duck(at, 0.25, 1.2); boomAt(at, 0.8, pan, 3); clank(at + 0.1, 0.7, pan, 1.2); }
    else if (w === 'kneel') boomAt(at, 0.8 * nr, pan, 2.2);
    else if (w === 'spin') { let when = at; for (let i = 0, cnt = isLite ? 14 : 34; i < cnt; i++) { const step = isLite ? i * (34 / 14) : i, gap = 0.13 * Math.exp(-step * 0.09) + 0.03 + 0.12 * Math.max(0, (step - 22) / 12) ** 2; clicks(when, 1, 0, 0.3, pan, 1600); when += gap * (isLite ? 34 / 14 : 1); } }
    else if (w === 'halt') { clank(at, 1.4, pan, 1.6); duck(at + 0.05, 0.3, 2.2); }
    else if (w === 'subjugated') { for (const [f, d] of [[110, 0], [164.8, 0.5], [220, 1.0], [277.2, 1.5]]) bell(at + d, f, 0.09, 6, mix); }
    else if (w === 'allyRise') { bell(at, 110, 0.12, 4, mix, pan); clicks(at + 0.6, 4, 0.12, 0.1, pan, 2600); }
    else if (w === 'order') clicks(at, 2, 0.05, 0.25, pan, 1800);
  }
  /** His presence, while he is there: a pressure under hearing; and the meadow's own sounds stepping back. */
  function mahoragaFeed(m, dt) {
    const at = t(), hushK = m.hush ?? 0, alive = m.presence ?? 0;
    aim(bedsHush.gain, 1 - 0.94 * hushK, 0.5, at);
    if (hushK > 0.3) hushed(4, 6);
    if (alive > 0 && !mhPres) {
      const v = { bus: G(0), stuff: [] }; send(v.bus, { air: 0.2 });
      for (const [f, g] of [[30.9, 0.6], [46.2, 0.35], [61.7, 0.1]]) { const o = O('sine', f), e = G(g); chain(o, e, v.bus); o.start(at); v.stuff.push(o); }
      const n = noise('brown', at), ng = G(0.25); chain(n, F('lowpass', 140, 0.7), ng, v.bus); v.stuff.push(n, ...waver(ng, at, 0, [0.21, 0.37], 0.2));
      mhPres = v;
    }
    if (mhPres) {
      aim(mhPres.bus.gain, alive * (0.08 + 0.32 * (m.near ?? 0)), 0.4, at);
      if (alive <= 0) { const v = mhPres; mhPres = null; v.bus.gain.setTargetAtTime(0, at, 0.5); for (const s of v.stuff) { try { s.stop(at + 2); } catch { /* done */ } } }
    }
    void dt;
  }
  // The Void Lance. Draw is a deep hum that draws in, air rushing toward it; Red a harder buzz over it that pushes
  // out. Brought together the two beat against each other, faster and faster, until they are one note; and the world
  // goes quiet round it, a low chord that throbs, with a crackle in it. Each line of the incantation is a low bell,
  // and the chord is said deeper with it. Thrown: a crack, the world stepped back, and a tearing roar that goes away
  // from you, with the ground's rumble under it; and as it takes things, a hiss where each was.
  let hp = null, hpTook = 0;
  function hpLayer(v, nodes, gain, sources) { const g = G(0); chain(...nodes, g, v.bus); for (const s of sources) { s.start(); v.stuff.push(s); } env(g.gain, t(), [[0, 0.0001], [0.35, gain]], true); return g; }
  function hpBegin() {
    if (hp) hpEnd(0.05);
    const v = { bus: G(0.9), stuff: [], layers: {} };
    send(v.bus, { air: 0.3, hills: 0.1 });
    // Blue: two sines a little apart, and air drawn in toward it
    const b1 = O('sine', 55), b2 = O('sine', 110.6), bl = F('lowpass', 600, 0.7), bm = G(1);
    b1.connect(bm); b2.connect(G(0.45)).connect(bm);
    v.layers.blue = { g: hpLayer(v, [bm, bl], 0.42, [b1, b2]), o: [b1, b2] };
    const nb = noise('pink', t()), nbf = F('bandpass', 900, 1.6), nbg = G(0);
    chain(nb, nbf, nbg, v.bus); v.stuff.push(nb);
    env(nbf.frequency, t(), [[0, 2600], [0.6, 500]], true); env(nbg.gain, t(), [[0, 0.0001], [0.5, 0.22], [0.62, 0.08]], true);
    v.layers.air = { g: nbg, f: nbf };
    hp = v;
  }
  function hpRed() {
    const v = hp; if (!v) return;
    const r = O('sawtooth', 82.4), r2 = O('square', 164.3), rf = F('bandpass', 700, 2.2), rm = G(1);
    r.connect(rm); r2.connect(G(0.25)).connect(rm);
    const g = hpLayer(v, [rm, shaper(2.5), rf], 0.13, [r, r2]);
    env(rf.frequency, t(), [[0, 300], [0.4, 900]], true);
    v.layers.red = { g, o: [r, r2] };
  }
  function hpMeet() {
    const v = hp; if (!v) return;
    const at = t(), T = 0.6;
    // (each pulled to the same note: the beat between them quickens and is gone)
    for (const o of v.layers.blue?.o ?? []) o.frequency.exponentialRampToValueAtTime(o.frequency.value * (73.42 / 55), at + T);
    for (const o of v.layers.red?.o ?? []) o.frequency.exponentialRampToValueAtTime(o.frequency.value * (73.6 / 82.4), at + T);
    if (v.layers.air) { env(v.layers.air.f.frequency, at, [[0, 500], [T, 3200]], true); env(v.layers.air.g.gain, at, [[0, 0.08], [T * 0.9, 0.3], [T, 0.0001]], true); }
  }
  function hpMade() {
    const v = hp; if (!v) return;
    const at = t();
    for (const k of ['blue', 'red']) if (v.layers[k]) v.layers[k].g.gain.setTargetAtTime(0.0001, at, 0.05);
    // the meeting: a ringing like struck glass, and a blow felt more than heard
    for (const [f, g] of [[1174.7, 0.12], [1762, 0.07], [2349, 0.04]]) { const o = O('sine', f), e = G(0); chain(o, e, v.bus); env(e.gain, at, [[0, 0.0001], [0.004, g], [1.8, 0.0001]], true); o.start(at); o.stop(at + 1.9); }
    thud(at, 0.7, 0.9, head);
    // the chord it is: low, a fifth and an octave over it, each a little out so that it throbs
    const m = G(1), lf = F('lowpass', 900, 0.8);
    const os = [[73.42, 1], [73.9, 0.6], [110.1, 0.5], [146.8, 0.32], [220.4, 0.12]].map(([f, g]) => { const o = O(f > 200 ? 'triangle' : 'sine', f); o.connect(G(g)).connect(m); return o; });
    const dg = hpLayer(v, [m, lf], 0.36, os);
    // (and the crackle of it: noise let through in short uneven bursts)
    const cn = noise('white', at), cf = F('highpass', 3500, 0.7), cg = G(0);
    chain(cn, cf, cg, v.bus); v.stuff.push(cn);
    for (const r of [31, 47, 73]) { const l = O('sine', r * (0.9 + 0.2 * R())); chain(l, G(0.017), cg.gain); l.start(at); v.stuff.push(l); }
    v.layers.drone = { g: dg, o: os, crackle: cg, low: lf };
    // (the world steps back from it)
    beds.gain.setTargetAtTime(0.25, at, 0.4);
  }
  function hpWord(line, big) {
    const at = t(), base = big ? 73.42 : [98, 110, 123.47, 130.81][line ?? 0] ?? 98;
    // a low bell: its note, and the partials that make it a bell and not a tone
    for (const [k, g, d] of [[1, 0.22, 3.2], [2.0, 0.08, 2.2], [2.76, 0.07, 1.6], [5.4, 0.03, 0.9]]) { const o = O('sine', base * k * (big ? 1 : 2)), e = G(0); chain(o, e, head); env(e.gain, at, [[0, 0.0001], [0.006, g * (big ? 1.2 : 0.8)], [d, 0.0001]], true); o.start(at); o.stop(at + d + 0.05); }
    if (big) thud(at, 0.5, 1.2, head);
    // (and the chord is said deeper)
    if (hp?.layers.drone && line !== null && line !== undefined) { hp.layers.drone.g.gain.setTargetAtTime(0.36 + 0.06 * (line + 1), at, 0.2); hp.layers.drone.low.frequency.setTargetAtTime(900 + 250 * (line + 1), at, 0.3); }
  }
  function hpEnd(over = 0.15) {
    const v = hp; if (!v) return;
    const at = t();
    v.bus.gain.cancelScheduledValues(at); v.bus.gain.setTargetAtTime(0, at, over / 3);
    for (const s of v.stuff) s.stop(at + over * 2 + 0.05);
    beds.gain.setTargetAtTime(1, at, 1.2);
    hp = null;
  }
  function hpFire(o) {
    const at = t(), big = 1 + 0.6 * (o.more ?? 0);
    hpEnd(0.04);
    duck(at, 0.12, 0.6);
    // the crack of it going
    { const n = noise('white', at, at + 0.12), hf = F('highpass', 1400, 0.7), e = G(0); chain(n, hf, e, shaper(2), head); env(e.gain, at, [[0, 0.0001], [0.003, 0.9], [0.11, 0.0001]], true); }
    thud(at, 1.0 * big, 2.4, head);
    // the roar, tearing, going away: lower as it goes, and duller
    const rn = noise('pink', at, at + 4.2), rb = F('bandpass', 500, 0.9), rl = F('lowpass', 4000, 0.6), rg = G(0);
    chain(rn, rb, rl, shaper(1.8), rg); send(rg, { air: 0.4, hills: 0.5 });
    env(rb.frequency, at, [[0, 1800], [0.25, 900], [3.8, 160]], true); env(rl.frequency, at, [[0, 6000], [3.8, 500]], true);
    env(rg.gain, at, [[0, 0.0001], [0.03, 0.75 * big], [0.8, 0.5 * big], [4.1, 0.0001]], true);
    // and under it the ground's own note, falling
    const sub = O('sine', 46), sg = G(0); chain(sub, sg, mix); env(sub.frequency, at, [[0, 46], [3, 27]], true); env(sg.gain, at, [[0, 0.0001], [0.05, 0.55 * big], [3.4, 0.0001]], true); sub.start(at); sub.stop(at + 3.5);
    beds.gain.setTargetAtTime(0.3, at, 0.05); beds.gain.setTargetAtTime(1, at + 2.5, 2);
  }
  function hpTake(o) {
    const at = t();
    if (at - hpTook < 0.07) return;
    hpTook = at;
    const { pan, near } = hear(o.p), much = Math.min(1, ((o.n ?? 0) + 6 * (o.trees ?? 0)) / 30), n = noise('pink', at, at + 0.4), f = F('bandpass', 1200 + 1600 * R(), 1.2), e = G(0);
    chain(n, f, e, P(pan)); send(e, { air: 0.3 });
    env(e.gain, at, [[0, 0.0001], [0.01, (0.08 + 0.3 * much) * (0.3 + 0.7 * near)], [0.35, 0.0001]], true);
  }
  function lanceCue(o) {
    const w = o.what;
    if (w === 'begin') hpBegin();
    else if (w === 'red') hpRed();
    else if (w === 'meet') hpMeet();
    else if (w === 'made') hpMade();
    else if (w === 'word') hpWord(o.line, o.big);
    else if (w === 'full') { if (hp?.layers.drone) { const sub = O('sine', 36.7), g = G(0); chain(sub, g, hp.bus); hp.stuff.push(sub); sub.start(); env(g.gain, t(), [[0, 0.0001], [0.4, 0.4]], true); } }
    else if (w === 'fire') hpFire(o);
    else if (w === 'take') hpTake(o);
    else if (w === 'fizzle') { if (hp) for (const k in hp.layers) for (const os of hp.layers[k].o ?? []) os.frequency.exponentialRampToValueAtTime(os.frequency.value * 0.5, t() + 0.3); hpEnd(0.3); }
    else if (w === 'stop') hpEnd(0.1);
  }
  const cosmosCue = createCosmosSound({ ctx, play, thud, duck, hear, noise, O, G, F, P, chain, env, shaper, head, R, lite: isLite });

  function cue(what, o) {
    if (what === 'mahoraga') { mahoragaCue(o); return; }
    if (what === 'lize') { lizeCue(o); return; }
    if (what === 'king') { kingCue(o); return; }
    if (what === 'briar') { briarCue(o); return; }
    if (what === 'carmilla') { carmillaCue(o); return; }
    if (what === 'lance') { lanceCue(o); return; }
    if (what.startsWith('gather')) { moonCue(what, o); return; }
    const at = t();
    // The Cleave: a soft glowing swoosh while the line is drawn; let go, a short ringing swoosh like a blade drawn,
    // and the world falls silent for the frozen instant; then the cut lands, a deep heavy hit, and stone grinds as
    // the halves begin to slide, with masonry breaking under it.
    // The meadow put back as it was: a soft rush of light, and leaves settling.
    // The Colossus: a stand-in made of what is already recorded here, until he has sounds of his own.
    // Hollow Purple: a rising hum as the two are gathered; a ring as they meet; a deep tearing boom as it goes; the
    // crack of stone where it eats through what is built; and a last dull boom where it comes apart. (Made of what is
    // already here, until it has sounds of its own.)
    // A domain: a low gathering while it waits; as it is called, a deep boom and a blade drawn; within it, the hiss of
    // cuts over and over, and stone breaking where they meet the walls; an impact frame, a hard ring; then it falls quiet.
    // The golem: a grinding groan as it wakes; each step a deep thud; the fist raised, stone grinding; brought down, a
    // great slam; and when it falls, a long collapse. (Made of what is already here.)
    // Defensive Magic: a soft chime as each pair of cells is laid; a clear ring as the ward is set; a hard crack where it
    // is struck, glass where a cell breaks.
    // Zoltraak: a small bright note as each circle is written; each beam a hard bright crack.
    if (what === 'zoltraak') {
      if (o.what === 'write') { play('glint', { at, gain: 0.07, rate: 2 + 0.3 * Math.random(), shape: [[0, 1], [0.2, 0.001]] })?.stop(at + 0.25); return; }
      if (o.what === 'begin') { play('glint', { at, gain: 0.25, rate: 1.4, rev: true, shape: [[0, 0.2], [0.25, 1], [0.5, 0.001]] })?.stop(at + 0.55); return; }
      if (o.what === 'fire') { play('wardzap', { at, gain: 0.3, rate: 1.6 + 0.3 * Math.random(), to: head }); play('snap', { at, gain: 0.18, rate: 1.8, to: head }); return; }
      if (o.what === 'gather') { play('glint', { at, gain: 0.4, rate: 0.9, rev: true, shape: [[0, 0.2], [0.5, 1], [0.6, 0.001]] })?.stop(at + 0.65); return; }
      if (o.what === 'great') { duck(at, 0.15, 0.8); play('boom', { at, gain: 1, rate: 1.1 }); play('wardzap', { at, gain: 0.8, rate: 0.55, to: head }); play('slash', { at, gain: 0.8, rate: 0.6, to: head }); play('rockbreak', { at: at + 0.1, gain: 0.6, rate: 0.8 }); return; }
      return;
    }
    if (what === 'barrier') {
      if (o.what === 'lay') { play('glint', { at, gain: 0.08, rate: 1.6 + 0.4 * Math.random(), shape: [[0, 1], [0.25, 0.001]] })?.stop(at + 0.3); return; }
      if (o.what === 'begin') { play('glint', { at, gain: 0.3, rate: 1.2, rev: true, shape: [[0, 0.2], [0.3, 1], [0.6, 0.001]] })?.stop(at + 0.7); return; }
      if (o.what === 'set') { play('wardzap', { at, gain: 0.5, rate: 1.3, to: head }); play('glint', { at, gain: 0.35, rate: 1.5 }); return; }
      if (o.what === 'hit') { play('wardhit', { at, gain: 0.55, rate: 1.2, to: head }); return; }
      if (o.what === 'break') { play('wardhit', { at, gain: 0.6, rate: 1.5, to: head }); play('snap', { at, gain: 0.45, rate: 1.6, to: head }); return; }
      return;
    }
    if (what === 'golem') {
      if (o.what === 'step') { const lv = 0.35 + 0.65 * hear({ x: o.x, z: o.z }).near; play('thump', { at, gain: 0.7 * lv, rate: 0.45 }); play('boom', { at, gain: 0.35 * lv, rate: 0.5, low: 500 }); return; }
      if (o.what === 'wake') { play('grind', { at, gain: 0.6, rate: 0.6, shape: [[0, 0.2], [0.5, 1], [2, 0.001]] })?.stop(at + 2.2); play('boom', { at, gain: 0.4, rate: 0.4 }); return; }
      if (o.what === 'raise') { play('grind', { at, gain: 0.45, rate: 0.8, shape: [[0, 0.3], [0.8, 1], [1.4, 0.001]] })?.stop(at + 1.5); return; }
      if (o.what === 'swing') { play('slash', { at, gain: 0.6, rate: 0.4 }); return; }
      if (o.what === 'slam') { duck(at, 0.25, 0.8); play('boom', { at, gain: 1.0, rate: 0.75 }); play('slam', { at, gain: 1.0, rate: 0.5 }); play('rockbreak', { at, gain: 0.6, rate: 0.8 }); return; }
      if (o.what === 'fall') { play('slam', { at: at + 0.6, gain: 1.0, rate: 0.4 }); play('rockbreak', { at, gain: 0.7, rate: 0.6 }); play('grind', { at, gain: 0.6, rate: 0.5, shape: [[0, 0.3], [1, 1], [3, 0.001]] })?.stop(at + 3.2); return; }
      return;
    }
    if (what === 'clash') { duck(at, 0.2, 0.9); play('clang', { at, gain: 1, rate: 1.1, to: head }); play('clang', { at: at + 0.04, gain: 0.7, rate: 1.6, to: head }); play('shing', { at, gain: 0.9, rate: 1.2, to: head }); play('wardzap', { at, gain: 0.6, rate: 0.8, to: head }); play('slash', { at: at + 0.06, gain: 0.7, rate: 0.9, to: head }); play('boom', { at, gain: 0.5, rate: 1.5 }); return; }
    if (what === 'domain') {
      if (o.what === 'gather') { domainHum?.stop(at + 0.05); domainHum = play('glint', { at, gain: 0.25, rate: 0.4, low: 1800, shape: [[0, 0.1], [1, 1], [8, 0.8]] }); return; }
      if (o.what === 'none') { domainHum?.stop(at + 0.1); domainHum = null; return; }
      // (the world goes out: everything else is hushed, and one breath drawn in to the instant it is called)
      if (o.what === 'hush') { domainHum?.stop(at + 0.05); domainHum = null; duck(at, 0.06, 0.78); play('glint', { at, gain: 0.3, rate: 0.7, rev: true, low: 2400, shape: [[0, 0.05], [0.68, 1], [0.75, 0.001]] })?.stop(at + 0.8); return; }
      if (o.what === 'expand') { domainHum?.stop(at + 0.05); domainHum = null; duck(at, 0.15, 1.2); play('boom', { at, gain: 1.0, rate: 0.6 }); play('slam', { at, gain: 0.7, rate: 0.5 }); play('shing', { at: at + 0.9, gain: 0.7, rate: 0.8, to: head }); return; }
      if (o.what === 'cut') { if (at - domainCut > 0.09) { domainCut = at; play('slash', { at, gain: 0.18 + 0.15 * Math.random(), rate: 1.2 + 0.6 * Math.random(), air: 0.2 }); } return; }
      // (its floor of black water: a rush as it runs out, and the dripping of a great room while it lies there; a
      // small splash where a cut runs into it; a great one where a Cleave comes down across it; and as the dome
      // breaks, its pieces coming down into it one on another, and the last of it running away)
      if (o.what === 'flood') { play('surge', { at, gain: 0.5, rate: 0.85, air: 0.3 }); domainWater?.stop(at + 0.05); domainWater = play('drips', { at: at + 0.25, loop: true, gain: 0.55, fadeIn: 1.2, air: 0.35 }); return; }
      if (o.what === 'plash') { if (at - domainPlash > 0.1) { domainPlash = at; const n = Math.floor(Math.random() * 6); play(n < 4 ? `plash${n + 1}` : n < 5 ? 'splashsmall' : 'splashdrop', { at, gain: 0.14 + 0.12 * Math.random(), rate: 0.9 + 0.5 * Math.random(), pan: o.p ? hear(o.p).pan : 0, air: 0.2 }); } return; }
      if (o.what === 'splash') { play('splash', { at, gain: Math.min(0.85, 0.4 * o.big), rate: 0.85 + 0.25 * Math.random(), pan: o.p ? hear(o.p).pan : 0, air: 0.3 }); if (o.big > 1.5) play('waterhit', { at, gain: 0.7, air: 0.3 }); return; }
      if (o.what === 'drain') {
        if (domainWater) { env(domainWater.level.gain, at, [[0, 0.55], [1.2, 0.0001]], true); domainWater.stop(at + 1.3); domainWater = null; }
        play('rocksplash', { at: at + 0.3, gain: 0.5, rate: 0.9, air: 0.3 });
        for (let k = 0; k < 9; k++) play(k % 3 === 0 ? 'splashdrop' : k % 3 === 1 ? 'splashsmall' : `plash${1 + (k % 4)}`, { at: at + 0.3 + 0.11 * k + 0.07 * Math.random(), gain: 0.2 + 0.2 * Math.random(), rate: 0.75 + 0.5 * Math.random(), pan: Math.random() - 0.5, air: 0.25 });
        play('rush', { at: at + 0.5, loop: true, gain: 0.3, low: 1800, shape: [[0, 0.01], [0.35, 1], [1.5, 0.001]] })?.stop(at + 2.1);
        return;
      }
      if (o.what === 'dry') { domainWater?.stop(at + 0.05); domainWater = null; return; }
      if (o.what === 'hit') { play('rockbreak', { at, gain: Math.min(0.6, 0.15 + o.n / 40), rate: 0.9 + 0.3 * Math.random() }); return; }
      // (it breaks: ice let go all at once, a crack, and a blade's ring dying away)
      if (o.what === 'shatter') { play('ice', { at, gain: 0.9, rate: 0.75, to: head }); play('crack', { at: at + 0.03, gain: 0.8, rate: 0.9 }); play('bladering', { at, gain: 0.4, air: 0.4, to: head, shape: [[0, 1], [1.4, 0.001]] })?.stop(at + 1.5); return; }
      if (o.what === 'end') { play('glint', { at, gain: 0.2, rate: 0.5, rev: true, low: 2000, shape: [[0, 1], [0.8, 0.001]] })?.stop(at + 1); return; }
      return;
    }
    if (what === 'cosmos') {
      if (o.what === 'open') { domainHum?.stop(at + 0.05); domainHum = null; }
      cosmosCue(o);
      return;
    }
    if (what === 'gojo') {
      if (o.what === 'red') { duck(at, 0.25, 0.6); play('boom', { at, gain: 0.9, rate: 1.4 }); play('wardzap', { at, gain: 0.6, rate: 0.5, to: head }); play('slash', { at, gain: 0.5, rate: 0.6, to: head }); return; }
      if (o.what === 'shot') { play('wardzap', { at, gain: 0.45, rate: 1.1, to: head }); return; }
      if (o.what === 'burst') { play('boom', { at, gain: 0.7, rate: 1.2 }); play('rockbreak', { at, gain: 0.4, rate: 1 }); return; }
      if (o.what === 'blue') { play('glint', { at, gain: 0.45, rate: 0.45, rev: true, shape: [[0, 0.2], [0.3, 1], [0.9, 0.001]] })?.stop(at + 1); play('wardzap', { at, gain: 0.3, rate: 0.4, to: head }); return; }
      if (o.what === 'go') { play('glint', { at, gain: 0.3, rate: 0.8, shape: [[0, 1], [0.5, 0.001]] })?.stop(at + 0.6); return; }
      if (o.what === 'shut') { play('glint', { at, gain: 0.25, rate: 0.6, rev: true, low: 2500, shape: [[0, 1], [0.4, 0.001]] })?.stop(at + 0.45); return; }
      return;
    }
    if (what === 'purple') {
      if (o.what === 'gather') { purpleHum?.stop(at + 0.05); purpleHum = play('glint', { at, gain: 0.35, rate: 0.55, air: 0.3, shape: [[0, 0.1], [1.7, 1], [6, 0.8]] }); return; }
      if (o.what === 'fizzle') { purpleHum?.stop(at + 0.1); purpleHum = null; play('glint', { at, gain: 0.15, rate: 0.7, rev: true, low: 2500, shape: [[0, 1], [0.3, 0.001]] })?.stop(at + 0.35); return; }
      if (o.what === 'merge') { play('wardzap', { at, gain: 0.6, rate: 0.7, to: head }); play('clang', { at, gain: 0.25, rate: 0.6, to: head }); return; }
      if (o.what === 'fire') { purpleHum?.stop(at + 0.05); purpleHum = null; duck(at, 0.2, 0.7); play('boom', { at, gain: 0.9, rate: 1.25 }); play('slash', { at, gain: 0.7, rate: 0.5, to: head }); play('wardzap', { at, gain: 0.5, rate: 0.45, to: head }); return; }
      if (o.what === 'eat') { if (at - purpleEat > 0.15) { purpleEat = at; play('rockbreak', { at, gain: Math.min(0.7, 0.2 + o.n / 60), rate: 0.9 + 0.2 * Math.random() }); } return; }
      if (o.what === 'end') { play('boom', { at, gain: 0.45, rate: 0.8, air: 0.4 }); return; }
      if (o.what === 'cut') { duck(at, 0.3, 0.5); play('shing', { at, gain: 0.9, rate: 0.85, to: head }); play('clang', { at, gain: 0.5, rate: 0.7, to: head }); play('wardzap', { at, gain: 0.6, rate: 0.6, to: head }); return; }
      return;
    }
    if (what === 'giant') {
      if (o.what === 'rise') play('glint', { at, gain: 0.5, rate: 0.5 });
      else if (o.what === 'swing') play('slash', { at, gain: 0.6, rate: 0.45 });
      else { play('boom', { at, gain: 0.9, rate: 0.7 }); play('slam', { at, gain: 1.0, rate: 0.4 }); }
      return;
    }
    if (what === 'cleave') {
      if (o.what === 'draw') { cleaveDraw?.stop(at + 0.05); cleaveDraw = play('glint', { at, gain: 0.3, rate: 1.05, air: 0.25, shape: [[0, 0.2], [0.25, 1], [1.4, 0.8], [2.8, 0.001]] }); return; }
      if (o.what === 'cancel') { cleaveDraw?.stop(at + 0.12); cleaveDraw = null; play('glint', { at, gain: 0.12, rate: 0.8, rev: true, low: 2500, shape: [[0, 1], [0.3, 0.001]] })?.stop(at + 0.35); return; }
      if (o.what === 'release') {
        cleaveDraw?.stop(at + 0.03); cleaveDraw = null;
        duck(at, 0.08, 0.42);
        play('slash', { at, gain: 0.85, rate: 1.0, air: 0.3, to: head });
        // The piercing part of it. Steel drawn hard across steel, begun as it is let go so that it is at its sharpest
        // just as the cut is made (a sixth of a second on: cleave.js, T.duo); there, steel struck once; and the blade
        // ringing on after, one high clear note, through the dark of the instant.
        const cutAt = at + 0.167;
        play('shing', { at, gain: 0.85, rate: 1.05, to: head });
        play('clang', { at: cutAt - 0.04, gain: 0.5, rate: 1.1, to: head });
        play('bladering', { at: cutAt - 0.14, gain: 0.36, air: 0.35, to: head, shape: [[0, 0.4], [0.14, 1], [0.95, 0.001]] })?.stop(cutAt + 0.9);
        return;
      }
      if (o.what === 'hit') {
        const much = Math.min(1, (o.welds ?? 0) / 40 + (o.trees ?? 0) * 0.3 + (o.ground ?? 0) / 200);
        play('cuthit', { at, gain: 0.75 + 0.25 * much, to: head });
        play('slam', { at, gain: 0.25 + 0.3 * much, rate: 0.7, air: 0.3 });
        if (o.welds > 0) {
          play('grind', { at: at + 0.25, gain: 0.35 + 0.4 * much, rate: 0.9, from: 3, air: 0.2, shape: [[0, 0.2], [0.4, 1], [1.6, 0.7], [2.6, 0.001]] })?.stop(at + 2.9);
          play('rockbreak', { at: at + 0.08, gain: 0.3 + 0.3 * much, rate: 0.95 });
        }
        if (o.trees > 0) play('creaks', { at: at + 0.3, gain: 0.5, rate: 1.4, from: 4, shape: [[0, 0.3], [0.3, 1], [1.4, 0.001]] })?.stop(at + 1.5);
        return;
      }
      return;
    }
    // A ward (a duel): heard going up; it sings, a crystal glass, for as long as it is held; and heard coming down.
    // Another's is the same, a little lower, and quieter the further off they stand.
    if (what === 'ward') {
      const level = o.who === 'you' ? 1 : 0.3 + 0.7 * hear(o.p).near;
      if (!wards[o.who] && buffers.wardhum) { const g = G(0); play('wardhum', { at, loop: true, rate: o.who === 'you' ? 1 : 0.89, to: g }); send(g, { air: 0.3 }); wards[o.who] = g; }
      if (o.on) play('wardup', { at, gain: 0.6 * level, rate: 1.2, air: 0.2, shape: [[0, 1], [0.35, 0.5], [0.75, 0.001]] });
      else play('wardup', { at, gain: 0.2 * level, rate: 0.8, rev: true, low: 3000 });
      if (wards[o.who]) to(wards[o.who].gain, o.on ? 2.9 * level : 0, o.on ? 0.02 : 0.1);
      return;
    }
    // A menu: quiet, and never sharp. Which sounds it has is theirs to choose (`o.set`):
    //   paper     a sheet slid as the choice moves, slid further as one is made, drawn back for going back, and a
    //             paper opened for going into a game
    //   clicks    one very small dull click to move, a brighter one to choose, a few bubbles for going into a game
    //   balafon   a small click to move, two notes on a balafon to choose, the same lower for going back
    if (what === 'menu') {
      const k = o?.what, set = o?.set ?? 'paper';
      if (set === 'paper') {
        if (k === 'move') play('page', { at, gain: 0.5, rate: 1.5 + 0.25 * R(), to: ui, shape: [[0, 1], [0.08, 0.7], [0.17, 0.001]] });
        else if (k === 'back') play('page', { at, gain: 0.55, rate: 0.85, rev: true, to: ui });
        else if (k === 'start') play('leaf', { at, gain: 0.8, to: ui });
        else play('page', { at, gain: 0.8, rate: 1.05, to: ui });
      } else if (set === 'clicks') {
        if (k === 'move') play('click', { at, gain: 0.3, rate: 0.85 + 0.1 * R(), low: 3200, to: ui });
        else if (k === 'back') play('click', { at, gain: 0.4, rate: 0.6, low: 2600, to: ui });
        else if (k === 'start') { play('click', { at, gain: 0.4, to: ui }); play('bubbles', { at: at + 0.02, gain: 0.4, to: ui }); }
        else play('click', { at, gain: 0.55, rate: 1.15, low: 6000, to: ui });
      } else if (set === 'balafon') {
        if (k === 'move') play('click', { at, gain: 0.22, rate: 0.8, low: 2600, to: ui });
        else if (k === 'back') play('balafon', { at, gain: 0.45, rate: 0.75, to: ui, shape: [[0, 1], [0.3, 0.5], [0.6, 0.001]] });
        else if (k === 'start') play('balafon', { at, gain: 0.7, rate: 1.12, to: ui });
        else play('balafon', { at, gain: 0.6, to: ui });
      }
      return;
    }
    // A duel: what tells you a spell has landed. It is heard in the head, not at the place, the same at any distance
    // and wherever the eye is. `o.hard`, 0 to 1: a graze is light and bright, a heavy hit lower and fuller.
    if (what === 'hit') {
      const h = o.hard;
      duck(at, 0.3 - 0.08 * h, 0.45 + 0.3 * h);
      play('snap', { at, gain: 0.7 + 0.3 * h, rate: 1.15 - 0.25 * h, to: head });
      play('hit', { at, gain: 0.8 + 0.4 * h, rate: 1.3 - 0.45 * h, to: head });
      if (h > 0.45) play('thump', { at, gain: 0.7 * h, rate: 0.9, to: head });
      return;
    }
    // (cold beginning to wear them down: one soft bright note; and for as long as it does, `bite`: a shimmer of ice,
    // held and even, that comes in as it starts and goes as it stops)
    if (what === 'hitSoft') { play('hit', { at, gain: 0.3, rate: 1.6, shape: [[0, 1], [0.14, 1], [0.5, 0.001]], to: head }); return; }
    if (what === 'bite') {
      if (!bite) { if (!buffers.frostbite) return; bite = G(0); play('frostbite', { at, loop: true, high: 400, to: bite }); bite.connect(head); }
      to(bite.gain, o.on ? 1.6 : 0, o.on ? 0.08 : 0.3);
      return;
    }
    // (stopped by their ward; and `turned`: sent back by it, at you, or by yours at them)
    if (what === 'blocked') { duck(at, 0.4, 0.35); play('wardhit', { at, gain: 0.7, rate: 1.05, to: head, shape: [[0, 1], [0.5, 0.35], [1.1, 0.001]] }); play('thump', { at, gain: 0.35, rate: 0.8, to: head }); return; }
    if (what === 'turned') { duck(at, 0.4, 0.35); play('wardzap', { at, gain: 0.7, rate: 1.1, to: head }); play('wardhit', { at, gain: 0.45, rate: 1.4, to: head, shape: [[0, 1], [0.4, 0.3], [0.9, 0.001]] }); play('snap', { at, gain: 0.35, rate: 1.4, to: head }); return; }
    // (the hit that wins the round)
    if (what === 'slain') { duck(at, 0.3, 1.1); play('slain', { at, gain: 0.6, rate: 0.85, to: head }); play('hit', { at, gain: 0.5, rate: 0.7, to: head }); play('thump', { at, gain: 0.6, rate: 0.7, to: head }); return; }
    // (and what lands on you: heavy and dull, with none of the brightness of your own; `fallen`: the one that ends you)
    if (what === 'struck') { const h = o.hard; duck(at, 0.45, 0.35); play('struck', { at, gain: 0.45 + 0.25 * h, rate: 0.95 - 0.2 * h, to: head }); play('thump', { at, gain: 0.3 + 0.35 * h, rate: 0.75, to: head }); return; }
    if (what === 'fallen') { duck(at, 0.3, 1.1); play('struck', { at, gain: 0.7, rate: 0.6, to: head }); play('thump', { at, gain: 0.7, rate: 0.55, to: head }); return; }
    // Lightning (a duel): the snap of the arc, the surge of it, and a short crack of thunder under them for its
    // weight, together and at once. Another's is heard from where they stand, and quieter the further off.
    if (what === 'spark') {
      const { pan, near } = o.mine ? { pan: 0, near: 1 } : hear(o.p), level = o.mine ? 1 : 0.35 + 0.65 * near;
      play('crack', { at, gain: 0.6 * level, pan: pan * 0.6 });
      play('zap', { at, gain: 0.44 * level, rate: 1.1, pan: pan * 0.6, air: 0.2 });
      play('thunder', { at, gain: 0.2 * level, rate: 1.2, pan: pan * 0.4, shape: [[0, 1], [0.2, 0.55], [0.7, 0.001]] });
      return;
    }
    // A wall of stone (a duel), heard from where it is, quieter the further off. Up: a great blow of rock as it breaks
    // the ground, a low thud under that, stone grinding as the slabs come, and loose rock settling after. Struck: one
    // stone knocked, and masonry breaking with it if it was struck hard. Going back down: the grinding, and what falls
    // from it. Knocked down: rock struck three times over, a slide of it, and the dust.
    if (what === 'wall') {
      const { pan, near } = hear(o.p), level = 0.3 + 0.7 * near, pn = pan * 0.7;
      if (o.what === 'up') {
        play('rockup', { at, gain: 0.7 * level, pan: pn });
        play('slam', { at, gain: 0.3 * level, rate: 0.8, pan: pn });
        play('grind', { at, gain: 0.5 * level, rate: 1.25, pan: pn, from: 2, shape: [[0, 0.3], [0.12, 1], [0.4, 0.5], [0.75, 0.001]] })?.stop(at + 0.85);
        play('rubble', { at: at + 0.15, gain: 0.22 * level, rate: 1.1, pan: pn, shape: [[0, 1], [0.5, 0.6], [1.6, 0.001]] });
      } else if (o.what === 'hit') {
        const h = o.hard ?? 0.5;
        play('rockhit', { at, gain: (0.6 + 0.4 * h) * level, rate: 1.05 - 0.2 * h, pan: pn });
        if (h > 0.45) play('bricks', { at, gain: 0.28 * h * level, rate: 1.1, pan: pn, shape: [[0, 1], [0.4, 0.5], [1.2, 0.001]] });
      } else if (o.what === 'down') {
        play('grind', { at, gain: 0.85 * level, pan: pn, from: 5, shape: [[0, 0.2], [0.2, 1], [0.7, 0.6], [1.1, 0.001]] })?.stop(at + 1.2);
        play('dust', { at: at + 0.2, gain: 0.55 * level, pan: pn });
      } else {
        play('rockbreak', { at, gain: 0.7 * level, pan: pn });
        play('rubble', { at: at + 0.1, gain: 0.5 * level, pan: pn, shape: [[0, 1], [1.2, 0.7], [3, 0.001]] });
        play('dust', { at: at + 0.5, gain: 0.4 * level, pan: pn });
      }
      return;
    }
    // (and whoever it struck: it buzzes over them for as long as it crawls)
    if (what === 'shocked') {
      const { pan, near } = o.mine ? { pan: 0, near: 1 } : hear(o.p), level = o.mine ? 1 : 0.4 + 0.6 * near;
      play('shock', { at: at + 0.03, gain: 0.4 * level, rate: 1.1, pan: pan * 0.7, shape: [[0, 1], [0.25, 0.7], [0.5, 0.001]] });
      return;
    }
    if (what === 'fireBurst') hushed(5 + 6 * o.big, 6 + 6 * o.big); else if (what === 'windThrow') hushed(3, 5);
    if (what === 'fireThrow') {
      // thrown: a rush of flame leaving, and the kick of it
      const c = o.charge, band = F('bandpass', 1800, 0.9), e = G(0);
      env(band.frequency, at, [[0, 1800], [0.5, 260]], true); env(e.gain, at, [[0, 0.0001], [0.03, 0.5 + 0.5 * c], [0.65, 0.0001]], true);
      send(chain(noise('pink', at, at + 0.7), band, e), { air: 0.25 });
      play('swoosh', { at, gain: 0.6 + 0.5 * c, rate: 1.15 - 0.25 * c, air: 0.25, shape: [[0, 1], [0.8, 0.25], [1.7, 0.001]] });
      thud(at, 0.35 + 0.7 * c, 0.5, mix);
    } else if (what === 'fireBurst') {
      // landed: a blow, a ball of fire taking, and the ground told of it; bigger for a bolt held longer
      // (`o.level`: how much of its loudness it has: a duel's bursts are held back a little, there are so many)
      const { d, pan, near } = hear(o.p), big = o.big, level = (0.35 + 0.65 * near) * (0.55 + 0.45 * big) * (o.level ?? 1), tb = at + Math.min(d / 343, 0.12);
      const hit = G(level), lift = F('lowshelf', 120);
      lift.gain.value = 7;
      send(chain(hit, lift, P(pan * 0.6)), { air: 0.3, hills: 0.4 });
      env(pre.gain, tb, [[0, 0.5], [0.004, 0.5 + 0.3 * big], [0.4, 0.5 + 0.3 * big], [1.5, 0.5]]);
      const ce = G(0); env(ce.gain, tb, [[0, 0.9], [0.09, 0.0001]], true); chain(noise('white', tb, tb + 0.1), F('highpass', 800), ce, hit);
      play('boom', { at: tb, gain: 0.8, rate: 1.2 - 0.3 * big, to: hit, shape: [[0, 1], [0.8, 0.3], [2.2, 0.001]] });
      play('fireball', { at: tb, gain: 0.7, rate: 1.1 - 0.2 * big, to: hit, shape: [[0, 1], [1, 0.3], [3, 0.001]] });
      play('deep', { at: tb, gain: 0.7 * big, rate: 0.8, to: hit, shape: [[0, 1], [1, 0.3], [3, 0.001]] });
      play('slam', { at: tb, gain: 0.5 + 0.4 * big, rate: 0.65, to: hit });
      thud(tb, 0.8 + 0.5 * big, 0.9, hit);
      const le = G(0), low = F('lowpass', 2600, 0.6); env(low.frequency, tb, [[0, 2600], [1.2, 160]], true); env(le.gain, tb, [[0, buffers.boom ? 0.4 : 1.0], [1.6, 0.0001]], true); chain(noise('pink', tb, tb + 1.7), low, le, hit);
      if (roomFor(false)) {
        const bp = F('bandpass', 1800, 1.2), fp = P(pan * 0.5), ftrash = [bp, fp];
        chain(bp, fp, mix);
        let lastAt = -1, lastEmb = null;
        for (let k = 0, cnt = isLite ? 6 : 14; k < cnt; k++) {
          const s = ctx.createBufferSource(), when = tb + 0.1 + 1.6 * R() ** 1.5, eg = G((0.15 + 0.4 * R()) * level);
          s.buffer = grain; s.playbackRate.value = 0.35 + 0.8 * R();
          chain(s, eg, bp);
          track(s, [s, eg]);
          s.start(when);
          if (when > lastAt) { lastAt = when; lastEmb = s; }
        }
        if (lastEmb) track(lastEmb, ftrash); else freeNodes(ftrash);
      }
      // (on water it is put out at once: steam)
      if (o.water) { const e = G(0); swell(e.gain, tb, 1.4, 0.5 * level, 0.5); send(chain(noise('white', tb, tb + 1.5), F('highpass', 2200), e, P(pan)), { air: 0.3 }); }
    } else if (what === 'windThrow') {
      // thrown: one great push of air going away from them, low first, with the grass and leaves it takes
      const c = o.charge, push = G(0.6 + 0.6 * c), lift = F('lowshelf', 120);
      lift.gain.value = 8;
      send(chain(push, lift), { air: 0.3, hills: 0.3 });
      env(pre.gain, at, [[0, 0.5], [0.004, 0.5 + 0.3 * c], [0.5, 0.5 + 0.3 * c], [1.6, 0.5]]);
      thud(at, 0.9 + 0.6 * c, 0.8, push);
      play('deep', { at, gain: 0.5 * c, rate: 1.0, low: 320, to: push, shape: [[0, 1], [0.8, 0.3], [2, 0.001]] });
      play('slam', { at, gain: 0.3 + 0.4 * c, rate: 0.55, low: 500, to: push });
      const band = F('bandpass', 700, 0.7), e = G(0); env(band.frequency, at, [[0, 700], [1.0, 180]], true); env(e.gain, at, [[0, 0.0001], [0.05, 1.0], [1.3, 0.0001]], true); chain(noise('pink', at, at + 1.4), band, e, push);
      const he = G(0); env(he.gain, at, [[0, 0.0001], [0.04, 0.3], [0.6, 0.0001]], true); chain(noise('white', at, at + 0.65), F('highpass', 2500), he, push);
      const g = play('gusts', { at, loop: true, gain: 1.6, rate: 1.3, to: push, shape: [[0, 0.2], [0.12, 1], [1.8, 0.001]] }); g?.stop(at + 1.9);
      play('leaves', { at: at + 0.12, gain: 0.5, rate: 0.9, air: 0.3 });
    } else if (what === 'treeShake') {
      const h = hear(o), level = 0.35 + 0.65 * h.near;
      play('leaves', { at, gain: 0.7 * level, rate: 0.75 + 0.3 * R(), pan: h.pan, air: 0.3 });
      const g = play('treetops', { at, loop: true, gain: 1.2 * level, rate: 1.2, pan: h.pan, air: 0.3, shape: [[0, 0.1], [0.2, 1], [1.8, 0.001]] }); g?.stop(at + 1.9);
    }
  }

  // ---- their own footsteps
  const STEPS = { grass: 'grassstep', stone: 'stonestep', dirt: 'dirtstep', snow: 'snowstep', ash: 'ashstep', water: 'dirtstep' };
  // (with no recordings: the five steps on grass that come with the game, shaped to stand for the rest)
  const SHAPED = { grass: {}, dirt: { low: 2600, rate: 0.9 }, stone: { rate: 1.25 }, snow: { low: 3500, rate: 0.72 }, ash: { rate: 1.1 }, water: { low: 2600, rate: 0.9 } };
  const lastTake = {};
  let foot = 1, dipWas = null, groundedWas = true;
  /** What is under their feet: water, ground a spell froze or burnt, something built, the path, or grass. */
  function underfoot(world, walker) {
    const f = walker.feet, S = world.state, g = world.ground(f.x, f.z);
    if (g < world.water - 0.02) return 'water';
    const i = Math.floor((f.x - S.x0) / S.cell), j = Math.floor((f.z - S.z0) / S.cell);
    if (i >= 0 && j >= 0 && i < S.N && j < S.N) { const k = (j * S.N + i) * 4; if (S.data[k + 1] > 110) return 'snow'; if (S.data[k] > 110) return 'ash'; }
    if (world.walk && world.walk(f.x, f.z) > g + 0.03) return 'stone';
    return world.pathAt(f.x, f.z) > 0.5 ? 'dirt' : 'grass';
  }
  /** One step. `hard`: 0 strolling to 1 at a run. Never the same recording twice running; each foot a little to its own side. */
  const stepsAt = [];
  function step(surface, hard, at = t()) {
    foot = -foot;
    // (for the measuring tools: when each was heard, and on what)
    if (stepsAt.length < 400) stepsAt.push([Math.round(at * 1000) / 1000, surface]);
    let take;
    do take = 1 + Math.floor(R() * 8); while (take === lastTake[surface]);
    lastTake[surface] = take;
    const o = { at, gain: (0.17 + 0.13 * hard) * (0.85 + 0.3 * R()), rate: 0.94 + 0.12 * R(), pan: 0.14 * foot, air: 0.08 };
    if (!play(STEPS[surface] + take, o)) play(`free${1 + Math.floor(R() * 5)}`, { ...o, ...SHAPED[surface], rate: o.rate * (SHAPED[surface].rate ?? 1) });
    if (surface === 'water') {
      const e = G(0);
      swell(e.gain, at, 0.32, 0.22 + 0.2 * hard, 0.45);
      send(chain(noise('white', at, at + 0.35), F('bandpass', 1400 + 900 * R(), 0.9), e, P(0.14 * foot)), { air: 0.1 });
      const s = play('rush', { at, loop: true, gain: 0.5, rate: 1.3, pan: 0.14 * foot, shape: [[0, 0.1], [0.05, 1], [0.35, 0.001]] });
      s?.stop(at + 0.4);
    }
  }
  function stepFeed(world, walker) {
    // (the eye is lowest three quarters of the way through each rise and fall: that is when a foot is down)
    const dip = Math.floor((walker.stride * BOB) / (2 * Math.PI) - 0.75), at = t();
    if (dipWas !== null && dip !== dipWas && walker.grounded && walker.speed > 0.8) step(underfoot(world, walker), Math.min(1, walker.speed / 6.6));
    dipWas = dip;
    if (walker.grounded && !groundedWas) {
      // down from a jump: both feet, a moment apart, and the weight of it
      const s = underfoot(world, walker);
      step(s, 1, at); step(s, 1, at + 0.035);
      if (s === 'stone') play(`landstep${1 + Math.floor(R() * 3)}`, { at, gain: 0.3, air: 0.1 });
      thud(at, 0.12 + 0.2 * walker.landed, 0.25, mix);
    } else if (!walker.grounded && groundedWas) {
      // up: cloth, and the air
      const e = G(0);
      swell(e.gain, at, 0.28, 0.07, 0.5);
      chain(noise('pink', at, at + 0.3), F('bandpass', 700, 0.8), e, mix);
    }
    groundedWas = walker.grounded;
  }

  // ---- the place, and how it answers
  let place = null, lookIn = 0, life = 1, quietFor = 0;
  const RING = [[0, 0], ...[5, 11, 18].flatMap((r) => Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r]))];
  /** Something has happened that birds fly from: they are not heard for so many seconds, and then come back slowly. */
  let backIn = 16;
  // (`back`: how long they take to return: a long while after anything great, a few seconds after a small thing)
  // ---- time, stopped and wound back. While it is stopped the world's own sound is dulled and set back, as through
  // thick glass; the spell's own is not. A deep stroke as it stops, with the world's sound drawn away downward; a
  // heavy clock, going slowly; wound back, the clock runs fast and breaths of noise grow and are cut off (sound
  // heard backward); let go, the world's sound is let in again on a rising breath.
  const timeBus = G(1); timeBus.connect(pre);
  let tockIn = 0, tockAlt = false, swellIn = 0;
  const tock = (at, alt, level) => {
    const body = F('bandpass', alt ? 420 : 540, 5), low = F('lowpass', 1500, 0.6), e = G(0);
    env(e.gain, at, [[0, 0.0001], [0.004, level], [0.09, level * 0.12], [0.3, 0.0001]], true);
    chain(noise('white', at, at + 0.35), body, low, e, timeBus);
    thud(at, level * 0.9, 0.3, timeBus);
  };
  const breath = (at, from, to, lasts, level, grows) => {
    const band = F('bandpass', from, 1.1), e = G(0);
    env(band.frequency, at, [[0, from], [lasts, to]], true);
    env(e.gain, at, grows ? [[0, 0.0001], [lasts * 0.93, level], [lasts, 0.0001]] : [[0, 0.0001], [0.02, level], [lasts, 0.0001]], true);
    chain(noise('white', at, at + lasts + 0.05), band, e, timeBus);
    if (!grows) return;
    const deep = F('lowpass', 140, 0.7), d = G(0);
    env(d.gain, at, [[0, 0.0001], [lasts * 0.95, level * 2.6], [lasts, 0.0001]], true);
    chain(noise('brown', at, at + lasts + 0.05), deep, d, shaper(2), timeBus);
  };
  function timeFeed(time, dt) {
    const at = t();
    for (const what of time.heard()) {
      if (what === 'stop') {
        breath(at, 3200, 140, 0.28, 0.5, false); thud(at + 0.05, 1.5, 1.7, timeBus); thud(at + 0.05, 1.1, 0.5, timeBus);
        paramTarget.delete(ears.frequency); paramTarget.delete(hush.gain);
        ears.frequency.cancelScheduledValues(at); ears.frequency.setTargetAtTime(380, at, 0.05);
        hush.gain.cancelScheduledValues(at); hush.gain.setTargetAtTime(0.3, at, 0.05);
        tockIn = 1;
      } else if (what === 'back') swellIn = 0;
      else if (what === 'go') {
        breath(at, 160, 3600, 0.32, 0.45, true); thud(at + 0.31, 1, 0.8, timeBus);
        paramTarget.delete(ears.frequency); paramTarget.delete(hush.gain);
        ears.frequency.cancelScheduledValues(at); ears.frequency.setTargetAtTime(20000, at + 0.22, 0.12);
        hush.gain.cancelScheduledValues(at); hush.gain.setTargetAtTime(1, at + 0.22, 0.1);
      }
    }
    if (time.phase === 'idle') return;
    hushed(4);
    const back = time.back;
    if ((tockIn -= dt) <= 0) { tock(at, tockAlt, back > 0 ? 0.3 : 0.42); tockAlt = !tockAlt; tockIn = back > 0 ? Math.max(0.085, 0.34 / back) : 1; }
    if (back > 0 && (swellIn -= dt) <= 0) { const lasts = Math.max(0.36, 0.95 / (0.6 + 0.4 * back)); breath(at, 240 + 300 * R(), 900 + 1400 * R(), lasts, 0.34, true); swellIn = lasts * 0.84; }
  }

  const hushed = (seconds, back = 16) => { if (seconds >= quietFor) backIn = quietFor > 0 ? Math.max(backIn, back) : back; quietFor = Math.max(quietFor, seconds); };
  function placeFeed(world, walker, dt) {
    if (!loaded) return;
    if (!place) {
      const v = voice({ to: beds });
      v.birds = v.loop('birds', { high: 1100 }); v.trees = v.loop('treetops', { high: 300 }); v.grass = v.loop('grassy', {}); v.lake = v.loop('lake', {});
      v.cold = v.loop('whistle', { rate: 1.2 }); v.mill = v.loop('creaks', { rate: 0.6 });
      to(v.bus.gain, 0.55, 1);
      place = v;
    }
    // (gone in under a second; back over the better part of a minute)
    quietFor = Math.max(0, quietFor - dt);
    const want = quietFor > 0 || blazeAmount > 0.08 ? 0 : 1;
    life += (want - life) * Math.min(1, dt / (want > life ? backIn : 0.5));
    lookIn -= dt;
    if (lookIn > 0) return;
    lookIn = 0.25;
    // what is round about: how much of the ground near is burnt, frozen, overgrown, under water; how near a tree in leaf; the mill
    const f = walker.feet, S = world.state;
    let burnt = 0, frozen = 0, lush = 0, wet = 0, near = 0;
    for (let n = 0; n < RING.length; n++) {
      const x = f.x + RING[n][0], z = f.z + RING[n][1];
      if (world.ground(x, z) < world.water) wet++;
      if (n > 16) continue;
      const i = Math.floor((x - S.x0) / S.cell), j = Math.floor((z - S.z0) / S.cell);
      if (i < 0 || j < 0 || i >= S.N || j >= S.N) continue;
      const k = (j * S.N + i) * 4;
      if (S.data[k] > 110) burnt++; if (S.data[k + 1] > 110) frozen++; if (S.data[k + 3] > 110) lush++;
    }
    burnt /= 17; frozen /= 17; lush /= 17; wet /= RING.length;
    for (let i = 1; i < world.trees.length; i++) { const tr = world.trees[i]; if (tr.down || tr.burnt > 0.8 || !tr.clumps?.length) continue; near = Math.max(near, 1 - (Math.hypot(tr.x - f.x, tr.z - f.z) - (tr.r ?? 2) - 1) / 12); }
    near = Math.max(0, Math.min(1, near));
    // (the nearest mill, wherever there are mills: the meadow has its own by name, the Vale has three, named otherwise)
    let mill = 0;
    if (!CITY) for (const name in SITES) if (name.startsWith('mill')) mill = Math.max(mill, 1 - Math.hypot(SITES[name][0] - f.x, SITES[name][1] - f.z) / 22);
    const k = 1.2;
    to(place.birds.g.gain, 2.4 * life * (1 - 0.85 * frozen) * (1 - 0.8 * burnt) * (1 + 0.5 * lush), k);
    to(place.trees.g.gain, 0.8 * near * (0.2 + 0.8 * life), k);
    to(place.grass.g.gain, 0.8 * world.grassAt(f.x, f.z) * (1 - burnt) * (1 - frozen), k);
    to(place.lake.g.gain, 1.0 * Math.min(1, wet * 2.5) ** 0.7, k);
    to(place.cold.g.gain, 0.45 * frozen, k);
    to(place.mill.g.gain, 0.7 * mill, k);
  }

  // ---- what is watched, each frame
  let keyWas = null;
  let pitWas = 'idle', pitGust = false, pitHeard = null, galeWas = 'idle', flashWas = 0;
  let was = 'idle', gustDue = false, brokeBefore = 0, debrisAt = 0, heard = null, volume = 1, quiet = false, T = 0, rendering = null, waking = false;
  return {
    ctx, ready,
    get stats() { return { ...stats, state: ctx.state, baseLatency: ctx.baseLatency ?? null }; },
    wake() { if (offline || waking || ctx.state === 'running' || ctx.state === 'closed') return; waking = true; Promise.resolve(ctx.resume()).catch(() => {}).finally(() => { waking = false; }); },
    sleep() { if (!offline && ctx.state === 'running') ctx.suspend(); },
    get volume() { return volume; }, set volume(v) { volume = v; out.gain.setTargetAtTime(quiet ? 0 : 0.9 * v, t(), 0.03); headOut.gain.setTargetAtTime(quiet ? 0 : 0.6 * v, t(), 0.03); ui.gain.setTargetAtTime(quiet ? 0 : v, t(), 0.03); },
    get quiet() { return quiet; }, set quiet(v) { quiet = v; out.gain.setTargetAtTime(v ? 0 : 0.9 * volume, t(), 0.03); headOut.gain.setTargetAtTime(v ? 0 : 0.6 * volume, t(), 0.03); ui.gain.setTargetAtTime(v ? 0 : volume, t(), 0.03); },
    dull(v) { const at = t(); paramTarget.delete(hush.gain); hush.gain.cancelScheduledValues(at); hush.gain.setTargetAtTime(v ? 0.16 : 1, at, 0.09); },
    cue, stepsAt,
    /** Whether a recording is there to be played. */
    has: (name) => Boolean(buffers[name]),
    update(dt, { blast, hole, twister, time, ruin, camera, fire, cast, theirs, world, walker, gather, mahoraga }) {
      domeWatch(dt);
      if (mahoraga) mahoragaFeed(mahoraga, dt);
      if (time) timeFeed(time, dt);
      const m = camera.matrixWorld.elements;
      eye.x = camera.position.x; eye.y = camera.position.y; eye.z = camera.position.z; eye.rx = m[0]; eye.rz = m[2];
      if (world && walker) { stepFeed(world, walker); placeFeed(world, walker, dt); }
      // (the birds leave for anything violent, and for as long as it lasts)
      if (blast.phase === 'gather' || blast.phase === 'fall' || hole.phase !== 'idle' || twister.phase !== 'idle' || (gather && gather.phase !== 'idle')) hushed(10);
      if (gather) moonFeed(gather);
      if (cast?.pour === 'frost') hushed(3, 5);
      if (cast) {
        // a different spell taken up: a small swish, and no more
        if (keyWas && cast.key !== keyWas) { const si = ['fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time'].indexOf(cast.key); seal((si < 0 ? 0 : si) % 6, t(), 0.3, true); }
        keyWas = cast.key;
        if (cast.key === 'fire' && cast.holding) flameFeed(cast.charge); else if (flame) { flame.end(0.12); flame = null; }
        if (cast.key === 'wind' && cast.holding) drawnFeed(cast.charge); else if (drawn) { drawn.end(0.12); drawn = null; }
        if (cast.pour === 'frost') jetFeed(cast, dt); else if (jet) { jet.end(0.35); jet.there.end(0.8); jet = null; }
        if (theirs?.pour === 'frost') jetFeedTheirs(theirs, dt); else if (other.jet) { other.jet.end(0.35); other.jet.there.end(0.8); other.jet = null; }
        if (cast.pour === 'growth' && cast.target) bloomFeed(cast, dt); else if (bloom) { bloom.end(2.2); bloom = null; }
      }
      if (fire) blazeFeed(fire, dt);
      const tw = twister.phase;
      if (tw !== galeWas) {
        if (tw === 'gather') galeBegin(twister.base);
        else if (tw === 'slam') galeStrike(twister.base);
        else if (tw === 'idle' && gale) galeEnd(gale, 0.4);
        galeWas = tw;
      }
      if (tw !== 'idle' && gale) {
        galeFeed(twister.base, twister.power, tw === 'gather' ? twister.power / 0.3 : 1, twister.fire, twister.frost, twister.spout, ruin?.held ?? 0, tw === 'lift', dt);
        // (its lightning, when it flickers: a tick of static, and a mutter after)
        if (twister.flash > 0.55 && flashWas <= 0.55 && tw !== 'slam') { const h = hear(twister.base); mutter((tw === 'gather' ? 0.6 : 1) * (0.3 + 0.7 * h.near), h.pan + R() - 0.5); }
      }
      flashWas = twister.flash;
      const at = hole.phase;
      if (at !== pitWas) {
        if (at === 'open') pitOpen(hole.centre);
        else if (at === 'shut' && pit) pitClose();
        else if (at === 'burst') { pitHeard = hear(hole.centre); pitBurst(hole.centre); pitGust = true; }
        else if (at === 'idle' && pit) pitShut(pit);
        pitWas = at;
      }
      if ((at === 'open' || at === 'shut') && pit) pitFeed(hole.grip, hole.closing, ruin?.held ?? 0, dt);
      if (at === 'burst' && pitGust && hole.shockR >= pitHeard.d) { pitGust = false; gust(0.7, pitHeard.pan); }
      const phase = blast.phase;
      if (phase !== was) {
        if (phase === 'gather') begin();
        else if (phase === 'fade') cancel();
        else if (phase === 'fall') fall();
        else if (phase === 'boom') { hushed(14); heard = hear(blast.centre); impact(blast.centre); gustDue = true; brokeBefore = ruin?.broken ?? 0; debrisAt = t() + 0.42; }
        was = phase;
      }
      if (phase === 'gather' && gathering) charge(blast.charge);
      if (phase === 'boom') {
        if (gustDue && blast.shockR >= heard.d) { gustDue = false; gust(Math.min(1, blast.shockP * 1.2), heard.pan); }
        if (debrisAt && t() >= debrisAt) { const n = (ruin?.broken ?? 0) - brokeBefore; debrisAt = 0; if (n > 4) debris(Math.min(1, 0.25 + n / 200), heard.pan); }
      }
    },
    /** With no sound card: lets `dt` of it be worked out, and waits until it has been. */
    async advance(dt) { T += dt; const there = ctx.suspend(T); if (rendering) ctx.resume(); else rendering = ctx.startRendering(); await there; },
    /** With no sound card: works out the rest and gives all of it back as a WAV file, in base64. */
    async finish() {
      ctx.resume();
      const b = await rendering, n = b.length, data = new DataView(new ArrayBuffer(44 + n * 4)), L = b.getChannelData(0), Rr = b.getChannelData(1);
      const text = (at, s) => { for (let i = 0; i < s.length; i++) data.setUint8(at + i, s.charCodeAt(i)); };
      text(0, 'RIFF'); data.setUint32(4, 36 + n * 4, true); text(8, 'WAVEfmt '); data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 2, true);
      data.setUint32(24, RATE, true); data.setUint32(28, RATE * 4, true); data.setUint16(32, 4, true); data.setUint16(34, 16, true); text(36, 'data'); data.setUint32(40, n * 4, true);
      let peak = 0;
      for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rr[i])); data.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); data.setInt16(46 + i * 4, Math.max(-1, Math.min(1, Rr[i])) * 32767, true); }
      const bytes = new Uint8Array(data.buffer); let s = '';
      for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { wav: btoa(s), peak };
    },
  };
}
