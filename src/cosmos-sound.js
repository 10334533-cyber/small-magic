// What Astral Firmament (cosmos.js) sounds like: a great hall with no walls, and what rings in it.
//
//   the hush    the day's sound steps back as the chart is written on the ground, and something very low comes up under it
//   the glass   rims of glass rubbed and struck: a fall of them as the night comes, and one for each star that wakes
//   the choir   nobody's voices, far back: a root, its fifth and its ninth, and never a third, so that it is neither
//               glad nor sad, only wide
//   the five    each constellation has a voice of its own: a string drawn and let go and its thunder (Orion), a bell so
//               low it is felt (the Seven Stars), a harp run up through every colour (Cassiopeia), something molten that
//               cracks (Antares), a long breath of wind with glass in it (Draco)
//
// All of it is written to G's Lydian scale (G A B C# D E F#), the stars' own chimes to its five plainest notes, so that
// however many fall together they are a chord and never a noise. It goes by its own way past the world's hush, through a
// hall of its own that is made once and kept (making one in the middle of a fight stalls the sound), is pressed gently
// so that it never clips nor starves the music, and can be let go at once.
export function createCosmosSound({ ctx, play, thud, duck, hear, noise, O, G, F, P, chain, env, shaper, head, R = Math.random, lite = false }) {
  const t = () => ctx.currentTime, RATE = ctx.sampleRate;
  const PENTA = [587.33, 659.25, 739.99, 880.0, 987.77, 1174.66, 1318.51, 1479.98, 1760.0];
  const LYD = [392.0, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1108.73, 1174.66, 1318.51, 1479.98, 1567.98];
  let hallConv = null, bus = null, hall = null, lastStar = -Infinity, pad = null, ending = null;
  const hallBuffer = () => {
    const n = Math.floor(RATE * 2.4), b = ctx.createBuffer(2, n, RATE);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const s = i / RATE; lp += (0.06 + 0.5 * Math.exp(-s * 0.9)) * (R() * 2 - 1 - lp); d[i] = lp * Math.min(1, s / 0.07) * Math.exp(-s * 1.55) * Math.min(1, (n - i) / (RATE * 0.4)) * 0.3; } }
    return b;
  };
  function open() {
    if (bus) return;
    bus = G(1);
    const comp = ctx.createDynamicsCompressor();
    Object.assign(comp.threshold, { value: -14 }); Object.assign(comp.knee, { value: 14 }); Object.assign(comp.ratio, { value: 3.5 }); Object.assign(comp.attack, { value: 0.008 }); Object.assign(comp.release, { value: 0.3 });
    const trim = G(0.62);
    chain(bus, comp, trim, head);
    hall = G(1);
    if (lite) {
      const wet = G(0.25), delays = [0.037, 0.061, 0.089], pans = [-0.75, 0, 0.75], extra = [];
      for (let i = 0; i < delays.length; i++) {
        const d = ctx.createDelay(0.25), lp = F('lowpass', 3000, 0.5), fbg = G(0.56), p = P(pans[i]);
        d.delayTime.value = delays[i];
        chain(hall, d, lp, p, wet);
        chain(lp, fbg, d);
        extra.push(d, lp, fbg, p);
      }
      wet.connect(bus);
      bus.parts = [comp, trim, wet, ...extra]; bus.wet = wet;
    } else {
      if (!hallConv) { hallConv = ctx.createConvolver(); hallConv.buffer = hallBuffer(); }
      const wet = G(0.7); chain(hall, hallConv, wet, bus);
      bus.parts = [comp, trim, wet]; bus.wet = wet;
    }
    lastStar = -Infinity;
  }
  function shut(over) {
    if (!bus) return; const b = bus, h = hall, at = t(); bus = hall = null; pad = null; ending = null;
    b.gain.cancelScheduledValues(at); b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), at); b.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.03, over));
    const o = O('sine', 20), z = G(0); chain(o, z, b); o.start(at); o.stop(at + over + 0.1);
    o.onended = () => { try { h.disconnect(); } catch {} if (hallConv) { try { hallConv.disconnect(b.wet); } catch {} } for (const n of [...b.parts, b, z]) { try { n.disconnect(); } catch {} } };
  }
  const out = (node, wet = 0.4, dry = 0.85) => { chain(node, G(dry), bus); if (wet) chain(node, G(wet), hall); return node; };

  // ---- what it is made of
  /** A rim of glass, rubbed: it swells, wavers a little, and goes on a while. A twelfth over it, very faint, is what makes it glass. */
  function glass(at, f, level, lasts, { pan = 0, rise = 0.35, wet = 0.8 } = {}) {
    const e = G(level), vib = O('sine', 3.6 + 1.4 * R()), vd = G(f * 0.002); chain(vib, vd); vib.start(at); vib.stop(at + lasts + 0.1);
    for (const [k, v, late] of [[1, 1, 0], [1.0025, 0.4, 0], [3.0, 0.07, 0.12]]) { const o = O('sine', f * k), g = G(0); vd.connect(o.frequency); chain(o, g, e); env(g.gain, at, [[0, 0.0001], [Math.max(0.02, rise * (1 + late)), v], [lasts * (1 - late * 1.5), 0.0001]], true); o.start(at); o.stop(at + lasts + 0.05); }
    out(chain(e, P(pan)), wet); return e;
  }
  /** One of the voices on a note: two reeds a hair apart through the two hollows of a mouth that says nothing. */
  function voice(at, f, level, lasts, { pan = 0, rise = 0.9, wide = 0.5, fall = 1.2 } = {}) {
    const src = G(1), e = G(0), l = O('sine', 4.4 + 0.8 * R()), d = G(f * 0.0035); chain(l, d); l.start(at); l.stop(at + lasts + 0.1);
    for (const [type, det, gain] of [['sawtooth', -0.003, 0.26], ['triangle', 0.003, 0.4]]) { const o = O(type, f * (1 + det)); d.connect(o.frequency); chain(o, G(gain), src); o.start(at); o.stop(at + lasts + 0.1); }
    for (const [hz, q, v] of [[420 + 300 * wide, 3.4, 0.85], [900 + 380 * wide, 4.6, 0.42]]) chain(src, F('bandpass', hz, q), G(v), e);
    env(e.gain, at, [[0, 0.0001], [Math.max(0.05, rise), level * 0.55], [Math.max(rise + 0.05, lasts - fall), level * 0.46], [lasts, 0.0001]], true);
    out(chain(e, P(pan)), 0.9, 0.3); return e;
  }
  /** A crystal struck: its note, and two that are not of its scale and die sooner, as a bell's are. Never a click. */
  function chime(at, f, level, lasts, pan = 0, wet = 0.6, plain = false) {
    const e = G(level);
    for (const [k, v, part] of plain ? [[1, 1, 1], [2.76, 0.22, 0.4]] : [[1, 1, 1], [2.76, 0.26, 0.45], [5.4, 0.1, 0.22]]) { const o = O('sine', f * k), g = G(0); chain(o, g, e); env(g.gain, at, [[0, 0.0001], [0.004, v], [lasts * part, 0.0001]], true); o.start(at); o.stop(at + lasts * part + 0.03); }
    out(chain(e, P(pan)), wet, 0.6);
  }
  /** A great bell, low: its hum, its strike a tenth above, and the rest. It is felt before it is heard. */
  function bell(at, f, level, lasts, pan = 0) {
    const e = G(level);
    for (const [k, v, part] of [[0.5, 0.55, 1], [1, 1, 0.8], [1.19, 0.4, 0.55], [1.5, 0.3, 0.45], [2.0, 0.34, 0.4], [2.74, 0.16, 0.25], [4.07, 0.07, 0.14]]) { const o = O('sine', f * k * (1 + 0.0015 * (R() - 0.5))), g = G(0); chain(o, g, e); env(g.gain, at, [[0, 0.0001], [0.006, v], [lasts * part, 0.0001]], true); o.start(at); o.stop(at + lasts * part + 0.03); }
    out(chain(e, P(pan)), 0.7, 0.75);
  }
  /** Something under everything that comes up and goes: no stroke to it. */
  const sub = (at, f, level, lasts, peak = 0.4) => { const o = O('sine', f), e = G(0); env(e.gain, at, [[0, 0.0001], [lasts * peak, level], [lasts, 0.0001]], true); chain(o, e, bus); o.start(at); o.stop(at + lasts + 0.05); };
  /** Wind through a narrow place, going up or down: the air of it. */
  function sweep(at, lasts, level, from, to, { pan = 0, q = 1.4, wet = 0.5, kind = 'pink', peak = 0.5 } = {}) {
    const f = F('bandpass', from, q), e = G(0); env(f.frequency, at, [[0, from], [lasts, to]], true); env(e.gain, at, [[0, 0.0001], [lasts * peak, level], [lasts, 0.0001]], true);
    out(chain(noise(kind, at, at + lasts + 0.1), f, e, P(pan)), wet, 0.7);
  }
  /** A string let go: its note drops a little as it is loosed, and it is bright only at the first. */
  function twang(at, f, level, lasts, pan = 0) {
    const o = O('sawtooth', f * 1.06), l = F('lowpass', 5200, 3), e = G(0);
    env(o.frequency, at, [[0, f * 1.06], [0.05, f]], true); env(l.frequency, at, [[0, 5200], [lasts * 0.5, 520], [lasts, 240]], true); env(e.gain, at, [[0, 0.0001], [0.004, level], [lasts * 0.25, level * 0.4], [lasts, 0.0001]], true);
    o.start(at); o.stop(at + lasts + 0.05); out(chain(o, l, e, P(pan)), 0.55, 0.8);
  }
  /** Something breaking open: a hard edge of air, and nothing after it. */
  function crack(at, level, pan = 0) { const e = G(0); env(e.gain, at, [[0, 0.0001], [0.003, level], [0.05, level * 0.3], [0.32, 0.0001]], true); out(chain(noise('white', at, at + 0.36), F('highpass', 1800, 0.7), e, P(pan)), 0.5, 0.8); }
  /** Stone gone to liquid, heaving: a low growl that swells. */
  function molten(at, lasts, level, pan = 0) {
    const l = F('lowpass', 90, 1.6), e = G(0); env(l.frequency, at, [[0, 70], [lasts, 330]], true); env(e.gain, at, [[0, 0.0001], [lasts * 0.85, level], [lasts, 0.0001]], true);
    out(chain(noise('brown', at, at + lasts + 0.1), l, shaper(2.5), e, P(pan)), 0.3, 0.9);
  }
  const fade = (list, over) => { if (!list) return; const at = t(); for (const e of list) { try { if (e.gain.cancelAndHoldAtTime) e.gain.cancelAndHoldAtTime(at); else { const cur = e.gain.value; e.gain.cancelScheduledValues(at); e.gain.setValueAtTime(Math.max(0.0001, cur), at); } e.gain.setTargetAtTime(0.0001, at, Math.max(0.015, over / 3)); } catch { /* already ended */ } } };
  const where = (o) => (o.p ? hear(o.p) : { pan: 0, near: 1 });

  const cues = {
    // the first beat: the day steps back, the chart is written, a wave runs out; under it the night comes up
    open(at) {
      if (ending) shut(0.10);
      open(); duck(at, 0.4, 1.3);
      play('glint', { at, gain: 0.3, rate: 0.6, rev: true, low: 2200, to: bus, shape: [[0, 0.04], [0.42, 1], [0.48, 0.001]] })?.stop(at + 0.52);
      sub(at + 0.05, 49.0, 0.5, 3.0, 0.3); sub(at + 0.3, 73.42, 0.22, 2.6, 0.35);
      sweep(at, 1.5, 0.11, 300, 2600, { q: 0.9, wet: 0.7, peak: 0.6 });
      // (a fall of glass, high to low, as the light drains: each a little later and a little to one side)
      for (const [i, f] of [1479.98, 1318.51, 1108.73, 987.77, 739.99, 659.25, 587.33].entries()) chime(at + 0.03 + 0.058 * i, f, 0.075 - 0.005 * i, 1.5 + 0.12 * i, (i % 2 ? 0.5 : -0.5) * (1 - i / 9), 0.9);
      // (the choir: root, fifth, ninth. It stands under the whole of it, and is let down slowly)
      fade(pad, 0.2);
      pad = [voice(at + 0.4, 98.0, 0.3, 19, { rise: 1.5, wide: 0.25, fall: 3 }), voice(at + 0.55, 146.83, 0.24, 19, { pan: -0.4, rise: 1.7, wide: 0.5, fall: 3 }), voice(at + 0.7, 220.0, 0.2, 19, { pan: 0.4, rise: 1.9, wide: 0.8, fall: 3 })];
      pad.push(glass(at + 0.45, 293.66, 0.07, 18, { rise: 2.2, pan: 0.2, wet: 0.9 }), glass(at + 0.9, 440.0, 0.05, 17.5, { rise: 2.6, pan: -0.25, wet: 0.9 }));
    },
    // the second: the great clouds unfurl, the rings are drawn round overhead, the dust lifts
    bloom(at) {
      open(); sweep(at, 1.2, 0.08, 500, 4200, { q: 2.2, wet: 0.9, kind: 'white', peak: 0.7 });
      for (let i = 0, cnt = lite ? 6 : 9; i < cnt; i++) chime(at + (lite ? 0.16 : 0.11) * i + 0.02 * R(), LYD[2 + i], 0.036 + 0.003 * i, 1.4, (R() - 0.5) * 1.5, 1);
      glass(at + 0.2, 587.33, 0.075, 3.4, { rise: 0.7, pan: -0.3 }); glass(at + 0.5, 880.0, 0.05, 3.2, { rise: 0.8, pan: 0.3 }); glass(at + 0.8, 1108.73, 0.032, 3, { rise: 0.9 });
    },
    // the third: each of the five lit, star by star: its own note of the five, and its octave a breath after
    ignite(at, o) {
      open(); const { pan } = where(o), f = [587.33, 659.25, 739.99, 880.0, 987.77][(o.i ?? 0) % 5];
      chime(at, f, 0.1, 1.9, pan, 0.9); chime(at + 0.07, f * 2, 0.045, 1.4, -pan * 0.6, 1); glass(at, f * 0.5, 0.05, 1.8, { rise: 0.08, pan });
      if ((o.i ?? 0) === 4) { sub(at, 55, 0.3, 1.4, 0.2); glass(at + 0.12, 1479.98, 0.04, 2.4, { rise: 0.3 }); }
    },
    // one of them called on: what it does to make ready
    constellation(at, o) {
      open(); const { pan, near } = where(o), k = 0.55 + 0.45 * near;
      if (o.stage === 'fire') {
        for (let i = 0, cnt = lite ? 9 : 14; i < cnt; i++) { const idx = lite ? Math.round((i * 13) / 8) : i, n = idx < 11 ? 1 + idx : 11 - (idx - 11) * 2; chime(at + (lite ? 0.095 : 0.062) * i, LYD[n], (0.05 + 0.004 * Math.min(idx, 8)) * k, 1.0 + 0.05 * idx, pan + (i % 2 ? 0.35 : -0.35), 0.9); }
        glass(at, 783.99, 0.05 * k, 1.8, { rise: 0.2, pan }); return;
      }
      if (o.key === 'orion') { // (the string drawn: a note that is tightened, and the creak of it)
        glass(at, 196.0, 0.11 * k, 0.72, { rise: 0.5, pan, wet: 0.5 }); sweep(at, 0.65, 0.06 * k, 900, 2600, { pan, q: 5, wet: 0.4, peak: 0.9 });
        chime(at, 739.99, 0.05 * k, 0.8, pan);
      } else if (o.key === 'ursa') { // (a weight gathering: seven small strokes going down, over something low coming up)
        for (let i = 0; i < 7; i++) chime(at + 0.085 * i, LYD[10 - i], 0.04 * k, 0.9, pan + (i - 3) * 0.12, 0.8, true);
        sub(at, 61.74, 0.3 * k, 0.75, 0.9);
      } else if (o.key === 'cassiopeia') { // (five quick notes up, the five stars of the crown)
        for (let i = 0; i < 5; i++) chime(at + 0.07 * i, PENTA[i + 2], 0.05 * k, 0.9, pan + (i - 2) * 0.2, 0.9, true);
      } else if (o.key === 'scorpius') { // (the heart of it heating: a growl that climbs, and thin lines pulled tight)
        molten(at, 0.6, 0.4 * k, pan); for (let i = 0; i < 3; i++) twang(at + 0.1 + 0.14 * i, 880 + 220 * i, 0.03 * k, 0.3, pan);
      } else if (o.key === 'draco') { // (it draws breath)
        sweep(at, 0.58, 0.14 * k, 2400, 420, { pan, q: 1.6, wet: 0.6, peak: 0.85 }); glass(at, 277.18, 0.06 * k, 0.9, { rise: 0.4, pan });
      } else chime(at, 880, 0.06 * k, 1.2, pan);
    },
    // Orion's arrow: the string let go, the air split, and its thunder a moment after from the land
    lance(at, o) {
      open(); const { pan, near } = where(o), k = 0.5 + 0.5 * near; duck(at, 0.5, 0.5);
      twang(at, 98.0, 0.3 * k, 0.9, pan); twang(at + 0.004, 196.5, 0.13 * k, 0.6, pan); crack(at + 0.02, 0.22 * k, pan);
      sweep(at, 0.28, 0.2 * k, 6400, 700, { pan, q: 2.5, kind: 'white', peak: 0.08 });
      thud(at + 0.05, 0.75 * k, 0.9, bus); sub(at + 0.05, 43.65, 0.5 * k, 1.5, 0.08); play('boom', { at: at + 0.05, gain: 0.5 * k, rate: 0.9, pan, to: bus });
      for (let i = 0; i < 3; i++) chime(at + 0.09 + 0.11 * i, [1174.66, 880.0, 587.33][i], 0.05 * k, 1.5, pan + (i - 1) * 0.4, 1);
    },
    // the Seven Stars' weight: one stroke of a great bell, and the ground under it
    gravity(at, o) {
      open(); const { pan, near } = where(o), k = 0.5 + 0.5 * near; duck(at, 0.5, 0.7);
      bell(at, 98.0, 0.3 * k, 4.2, pan); bell(at + 0.012, 49.0, 0.26 * k, 3.4, pan); thud(at, 0.85 * k, 1.1, bus); sub(at, 36.71, 0.55 * k, 1.9, 0.07);
      play('slam', { at, gain: 0.45 * k, rate: 0.5, pan, to: bus }); sweep(at, 0.8, 0.09 * k, 180, 60, { pan, q: 1.1, kind: 'brown', peak: 0.15, wet: 0.2 });
    },
    // Antares comes down: it cracks, and what it struck is heard a long way
    meteor(at, o) {
      open(); const { pan, near } = where(o), k = 0.5 + 0.5 * near; duck(at, 0.45, 0.7);
      crack(at, 0.34 * k, pan); crack(at + 0.045, 0.2 * k, -pan * 0.5); thud(at + 0.01, 0.95 * k, 1.2, bus); sub(at, 41.2, 0.55 * k, 1.8, 0.06);
      molten(at + 0.05, 1.3, 0.28 * k, pan); play('boom', { at, gain: 0.55 * k, rate: 0.8, pan, to: bus }); play('rockbreak', { at: at + 0.03, gain: 0.35 * k, rate: 0.85, pan, to: bus });
      for (let i = 0; i < 5; i++) chime(at + 0.2 + 0.16 * i + 0.05 * R(), [1318.51, 1108.73, 880, 739.99, 554.37][i], 0.03 * k, 1.3, (R() - 0.5) * 1.4, 1, true);
    },
    // Draco breathes out: a long wind with glass in it, a fifth held over it
    breath(at, o) {
      open(); const { pan, near } = where(o), k = 0.5 + 0.5 * near;
      sweep(at, 1.45, 0.2 * k, 520, 3400, { pan, q: 1.2, wet: 0.7, peak: 0.25 }); sweep(at + 0.05, 1.4, 0.08 * k, 3200, 7400, { pan: -pan, q: 3, kind: 'white', wet: 0.8, peak: 0.3 });
      glass(at, 277.18, 0.1 * k, 1.7, { rise: 0.12, pan }); glass(at + 0.04, 415.3, 0.07 * k, 1.65, { rise: 0.15, pan: -pan * 0.5 }); sub(at, 69.3, 0.26 * k, 1.5, 0.2);
      for (let i = 0; i < 6; i++) chime(at + 0.15 + 0.19 * i, PENTA[(i * 2 + 3) % PENTA.length], 0.026 * k, 0.9, (R() - 0.5) * 1.6, 1, true);
    },
    // a star come down: one small note of the five, and not too many of them
    star(at, o) {
      if (!bus || at - lastStar < 0.12) return; lastStar = at; const { pan, near } = where(o);
      chime(at, PENTA[Math.floor(R() * PENTA.length)] * (R() < 0.3 ? 2 : 1), (0.022 + 0.018 * R()) * (0.4 + 0.6 * near), 0.42 + 0.3 * R(), pan * 0.9, 0.9, true);
    },
    wind(at) {
      open();
      sweep(at, 2.65, 0.23, 410, 1550, { kind: 'brown', q: 0.58, peak: 0.28, wet: 0.34 });
      sweep(at + 0.46, 2.54, 0.105, 2290, 460, { pan: 0.22, q: 0.65, peak: 0.34, wet: 0.47 });
    },
    // it ends: the choir let down, the glass falls away upward and out, the last of it the ninth alone
    end(at) {
      open(); fade(pad, 1.6); pad = null;
      const notes = lite ? [587.33, 739.99, 880.0, 1108.73, 1479.98, 2217.46] : [587.33, 739.99, 880.0, 1108.73, 1318.51, 1479.98, 1760.0, 2217.46];
      for (const [i, f] of notes.entries()) chime(at + 0.05 + (lite ? 0.23 : 0.17) * i, f, 0.06 * (1 - i / (notes.length + 3)), 1.6 + 0.1 * i, (i % 2 ? -0.5 : 0.5) * (i / notes.length), 1);
      glass(at + 0.2, 440.0, 0.08, 4.2, { rise: 0.8, pan: -0.2, wet: 1 }); glass(at + 1.1, 880.0, 0.05, 4.0, { rise: 0.9, pan: 0.2, wet: 1 });
      sweep(at, 2.2, 0.07, 3600, 500, { q: 1, wet: 0.8, peak: 0.2 }); sub(at, 49.0, 0.22, 2.4, 0.15);
      // (let the last glass ring out, then take its hall away on the sound's own clock)
      const b = bus, marker = O('sine', 20), silent = G(0);
      ending = b;
      chain(marker, silent, b); marker.start(at); marker.stop(at + 4.5);
      marker.onended = () => {
        silent.disconnect();
        if (bus === b && ending === b) shut(0.5);
      };
    },
    // (cut short: all of it let go)
    stop() { shut(bus ? 0.3 : 0.05); },
  };
  return (o) => { const f = cues[o.what]; if (f) f(t(), o); };
}
