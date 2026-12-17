// Two excerpts from Fate and Fortune. The second has its own downbeat so
// holding the spell for an arbitrary time never puts release off the beat.
export function createPurpleVoice({ t, G, F, O, chain, env, play, blastIn, hear, score }) {
  let wind = null,
    finale = null;
  function group() {
    const effects = G(),
      music = G();
    // Leave the space below the impacts for one coherent mono pressure track.
    const body = G(),
      cut = F('highpass', 78, 0.65),
      mud = F('peaking', 168, 0.84);
    mud.gain.value = -3.7;
    chain(effects, cut, mud, blastIn);
    body.connect(blastIn);
    music.connect(score);
    return { effects, music, body, nodes: [] };
  }
  function fade(g, seconds) {
    if (!g) return;
    const at = t();
    for (const node of [g.effects, g.music, g.body])
      env(node.gain, at, [
        [0, 1],
        [seconds, 0],
      ]);
    for (const s of g.nodes) s.stop(at + seconds + 0.005);
  }
  // Phase-aligned fundamental and second harmonic, with the upper partial
  // decaying first. The pitch settles before the sustained pressure arrives.
  function sub(g, delay, hz, level, length, attack = 0.024, weight = 0.26) {
    const at = t() + delay;
    for (const harmonic of [1, 2]) {
      const voice = O('sine', hz * harmonic),
        gain = G(0);
      const peak = level * (harmonic === 1 ? 1 : weight),
        dur = length * (harmonic === 1 ? 1 : 0.78);
      env(
        voice.frequency,
        at,
        [
          [0, hz * harmonic * 1.49],
          [attack * 1.75, hz * harmonic * 1.11],
          [dur * 0.46, hz * harmonic],
          [dur, hz * harmonic * 0.89],
        ],
        true,
      );
      env(gain.gain, at, [
        [0, 0],
        [attack, peak],
        [dur * 0.34, 0.87 * peak],
        [dur * 0.67, 0.51 * peak],
        [dur, 0],
      ]);
      chain(voice, gain, g.body);
      voice.start(at);
      voice.stop(at + dur + 0.008);
      g.nodes.push(voice);
      voice.onended = () => {
        const i = g.nodes.indexOf(voice);
        if (i !== -1) g.nodes.splice(i, 1);
      };
    }
  }
  function layer(g, name, delay, gain, rate, pan = 0, opts = {}) {
    const s = play(name, {
      at: t() + delay,
      gain,
      rate,
      pan,
      to: name === 'purpleScore' ? g.music : g.effects,
      ...opts,
    });
    // A charge can be held for minutes. Drop finished transients as we go.
    if (s) {
      g.nodes.push(s);
      s.onended = () => {
        const index = g.nodes.indexOf(s);
        if (index >= 0) g.nodes.splice(index, 1);
      };
    }
    return s;
  }
  return (cue, o) => {
    if (cue === 'purpleWind') {
      fade(wind, 0.04);
      fade(finale, 0.4);
      finale = null;
      wind = group();
      sub(wind, 0, 47, 0.49, 1.6, 0.17);
      sub(wind, o.contact, 41, 1.04, 1.42);
      sub(wind, o.fuse, 35, 1.25, 0.99);

      const a = o.contact,
        b = o.fuse;
      const add = (...args) => layer(wind, ...args);
      add('purpleScore', 0, 2.65, 1, 0, {
        shape: [
          [0, 0.005],
          [0.26, 0.9],
          [a - 0.04, 0.91],
          [a + 0.1, 0.82],
          [b - 0.25, 0.94],
          [b, 0.8],
          [b + 0.37, 1],
          [4.55, 0.96],
          [6, 0.5],
          [8.65, 0.001],
        ],
      })?.stop(t() + 8.7);
      // Broad, contrary motion. Let the choir carry the pitch.
      add('dgrush', 0, 0.53, 0.61, -0.27);
      add('rockbreak', 0.025, 0.18, 0.56, 0.4, { low: 3400 });
      const swell = {
        shape: [
          [0, 0.02],
          [0.45, 0.46],
          [a, 0.9],
          [b - 0.32, 1],
          [b - 0.07, 0.001],
        ],
      };
      add('lsgrowl', 0, 0.59, 0.84, -0.68, { ...swell, from: 3.9, bend: [0.73, b] });
      add('stress', 0, 0.51, 1.12, 0.61, { ...swell, from: 0.45, bend: [1.38, b] });
      add('lsbass', 0, 1.05, 0.87, 0, { ...swell, from: 2.7, low: 180 });
      add('dgwhoosh', a - 0.65, 0.8, 0.79, 0.5, {
        rev: true,
        shape: [
          [0, 0.03],
          [0.59, 1],
          [0.75, 0.001],
        ],
      });
      add('wardhit', a, 0.32, 0.71);
      add('dgsub', a, 0.41, 1.04, 0, { from: 0.32 });
      add('ice3', a + 0.08, 1.26, 0.9, -0.47);
      add('nbburn', a, 0.38, 1.07, 0.27, {
        from: 1.5,
        bend: [0.6, 1.42],
        shape: [
          [0, 0.06],
          [0.7, 0.37],
          [1.33, 0.9],
          [1.48, 0.001],
        ],
      });
      add('dgcrack', b - 0.04, 0.62, 0.8, 0.12);
      add('nhdistboom', b, 0.81, 1.13, 0);
      add('bladering', b + 0.05, 0.13, 0.56, -0.39, { high: 1200 });
      add('lsrumble', b, 0.73, 0.69, -0.22, { loop: true, fadeIn: 0.3, low: 1100 });
      add('lsgrowl', b, 0.44, 0.57, -0.19, { loop: true, fadeIn: 1.52, low: 620 });
      add('grind', b, 0.46, 0.79, 0.33, { loop: true, fadeIn: 0.55, low: 2500 });
      add('nbburn', b, 0.16, 0.54, 0.07, { loop: true, fadeIn: 0.4, high: 600 });
    } else if (cue === 'purplePulse' && wind) {
      const add = (...args) => layer(wind, ...args);
      sub(wind, 0.012, o.heavy ? 34 : 39, o.heavy ? 1.08 : 0.84, 0.81);
      sub(wind, 0.31, 51, 0.43, 0.48);
      sub(wind, 0.81, 36, 0.48, 0.79, 0.19);
      const hit = o.heavy ? 1.18 : 1;
      // The first impact has a second, smaller answer. The next swell
      // starts behind it so even a long hold has a breathing rhythm.
      add('dgsub', 0, 0.56 * hit, 0.8, 0, {
        from: 0.37,
        low: 168,
        shape: [
          [0, 0.77],
          [0.09, 1],
          [0.48, 0.001],
        ],
      });
      add('nhdistboom', 0.014, 0.53 * hit, 0.86, o.pan, {
        from: 0.094,
        low: 1560,
        shape: [
          [0, 0.7],
          [0.08, 1],
          [0.63, 0.001],
        ],
      });
      add('rockbreak', 0.051, 0.29, 0.57, -o.pan, {
        high: 800,
        shape: [
          [0, 0.87],
          [0.14, 0.4],
          [0.53, 0.001],
        ],
      });
      add('wardhit', 0.285, 0.32 * hit, 0.62, -o.pan, { low: 1100 });
      add('lsbass', 0.31, 0.91, 0.83, 0, {
        from: 4.15,
        low: 235,
        shape: [
          [0, 0.6],
          [0.065, 1],
          [0.64, 0.001],
        ],
      });
      add('stress', 0.49, 0.64, 1.08, o.pan, {
        from: 1.03,
        shape: [
          [0, 0.01],
          [0.72, 0.55],
          [0.93, 1],
          [1.09, 0.001],
        ],
      });
      add('dgrush', 1.03, 0.41, 1.09, -o.pan, {
        rev: true,
        shape: [
          [0, 0.01],
          [0.4, 0.71],
          [0.52, 0.001],
        ],
      });
      if (o.heavy) add('thunder', 0.1, 0.35, 0.62, -o.pan, { low: 880 });
    } else if (cue === 'purpleArc' && wind) {
      layer(wind, 'dgcrack', 0, 0.21, 0.6 + Math.random() * 0.55, o.pan, {
        from: 0.012,
        high: 480,
        shape: [
          [0, 1],
          [0.13, 0.14],
          [0.29, 0.001],
        ],
      });
      layer(wind, 'ice3', 0.04, 1.06, 0.6 + Math.random() * 0.62, -o.pan);
    } else if (cue === 'purpleSnap' || cue === 'purpleStop') {
      fade(wind, 0.058);
      wind = null;
      if (cue === 'purpleStop') {
        fade(finale, 0.16);
        finale = null;
      }
    } else if (cue === 'purpleFire') {
      finale = group();
      sub(finale, 0.012, 58, 1.4, 0.39, 0.009, 0.38);
      sub(finale, 0.082, 36, 1.64, 1.32, 0.047);
      sub(finale, 0.96, 44, 1.14, 1.26, 0.085);
      sub(finale, 1.82, 35, 1.18, 1.34, 0.074);
      sub(finale, 2.87, 41, 0.92, 0.88, 0.1);
      const add = (...args) => layer(finale, ...args);
      add('purpleScore', 0, 2.02, 1, 0, {
        from: 9,
        shape: [
          [0, 0.26],
          [0.19, 0.56],
          [0.56, 0.88],
          [1.35, 1],
          [2.04, 0.95],
          [3.32, 0.67],
          [5.12, 0.001],
        ],
      });
      add('snap', 0, 0.75, 1.13);
      add('dgtear', 0.006, 0.96, 1.24, -0.37, { high: 360, from: 0.21 });
      add('shock', 0.014, 0.8, 0.9, 0.31, { hills: 0.27 });
      add('nhdistboom', 0.027, 0.94, 0.82, 0, { from: 0.09 });
      add('dgsmash', 0.073, 0.87, 0.74, 0, { hills: 0.27 });
      add('dgsub', 0.07, 0.85, 0.78, 0, { from: 0.28 });
      add('boom', 0.11, 0.8, 0.69, 0.12, { hills: 0.28 });
      add('dgrush', 0.14, 0.92, 0.74, -0.43, { bend: [1.76, 1.4] });
      add('nbburn', 0.15, 0.68, 1.28, 0.3, {
        from: 1.86,
        bend: [2.6, 1.55],
        shape: [
          [0, 0.37],
          [0.44, 0.8],
          [1.45, 0.34],
          [2.12, 0.001],
        ],
      });
      add('quake', 0.11, 0.48, 0.84, 0, {
        from: 4.4,
        low: 480,
        shape: [
          [0, 0.14],
          [0.45, 1],
          [1.43, 0.55],
          [2.31, 0.001],
        ],
      });
      add('dgcrack', 0.38, 0.36, 0.7, 0.64, { high: 520 });
      add('rockbreak', 1.09, 0.44, 0.72, -0.57);
      add('rockbreak', 0.29, 0.57, 0.69, -0.48);
      add('rubble', 0.48, 1.28, 0.83, 0.5);
      add('quake', 1.15, 0.74, 0.71, 0.02, {
        from: 2.3,
        low: 520,
        shape: [
          [0, 0.001],
          [0.42, 0.72],
          [1.8, 1],
          [2.8, 0.001],
        ],
      });
      add('dgsmash', 1.63, 0.47, 0.68, 0.47, { low: 2100, hills: 0.4 });
      add('thunder', 2.14, 0.73, 0.61, -0.38, { low: 1600, hills: 0.39 });
      add('thunder', 0.68, 0.59, 0.78, 0.19, { low: 2200, hills: 0.38 });
    } else if (cue === 'purpleEnd' && finale) {
      const { near, pan } = hear(o);
      sub(finale, 0.035, 47, 1.17, 0.72);
      sub(finale, 0.29, 33, 1.6, 2.3, 0.049);
      sub(finale, 1.36, 40, 0.74, 2.67, 0.22);
      layer(finale, 'dgcrack', 0.42, 0.62, 0.68, -0.59, { hills: 0.28 });
      layer(finale, 'dgtear', 0.56, 0.7, 0.81, 0.61, { hills: 0.31, from: 0.16 });
      layer(finale, 'dgcrack', 1.26, 0.4, 0.76, -0.28, { hills: 0.43 });
      layer(finale, 'boom', 0.31, 0.92, 0.61, pan, { hills: 0.5, low: 4000 });
      layer(finale, 'quake', 0.28, 0.76, 0.68, 0, {
        from: 4.1,
        low: 660,
        shape: [
          [0, 0.01],
          [0.26, 1],
          [1.93, 0.54],
          [4.17, 0.001],
        ],
      });
      layer(finale, 'rubble', 0.48, 1.11, 0.84, -pan, { hills: 0.33 });
      layer(finale, 'thunder', 1.42, 0.44, 0.52, 0.46, { low: 1380, hills: 0.58 });
      layer(finale, 'deep', 2.02, 0.34, 0.68, -0.36, { low: 350 });
      layer(finale, 'dgsub', 0.25, 0.56, 0.78, 0, { from: 0.38 });
      layer(finale, 'rockbreak', 0.34, 0.44, 0.59, pan);
      layer(finale, 'deep', 0, 0.75 + near * 0.37, 0.78, pan, { hills: 0.58 });
      layer(finale, 'nhdistimpact', 0.04, 0.49 + near * 0.24, 0.94, pan, { from: 0.73, low: 1700 + near * 2600 });
      layer(finale, 'dgdebris', 0.21, 0.5, 0.71, -pan, { low: 2700 });
      layer(finale, 'thunder', 0.56, 0.53, 0.68, -pan, { low: 1400, hills: 0.4 });
    }
  };
}
