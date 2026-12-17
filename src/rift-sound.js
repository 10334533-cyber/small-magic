// Two independent buses. On release the choir and all the held textures fall
// away together. Schedule the three impact fronts on the audio clock.
export function riftVoice({ G, F, O, P, hear, t, play, env, chain, blastIn, score }) {
  let bus;
  function stop(fade = 0.06) {
    if (!bus) return;
    const when = t();
    for (const g of [bus.main, bus.music])
      env(g.gain, when, [
        [0, 1],
        [fade, 0],
      ]);
    for (const s of bus.sources) s.stop(when + fade + 0.012);
    bus = null;
  }
  function open() {
    const main = G(),
      music = G(),
      texture = G(),
      low = F('highpass', 46, 0.67);
    chain(texture, low, main, blastIn);
    music.connect(score);
    bus = { main, music, texture, sources: new Set() };
  }
  function keep(s) {
    if (!s) return;
    const pool = bus.sources;
    pool.add(s);
    s.onended = () => pool.delete(s);
  }
  function layer(sound, delay, gain, rate = 1, pan = 0, extra = {}) {
    keep(
      play(sound, { at: t() + delay, to: sound === 'riftChoir' ? bus.music : bus.texture, gain, rate, pan, ...extra }),
    );
  }
  function bass(delay, hz, level, span, rise = 0.03) {
    for (const n of [1, 2, 3]) {
      const at = t() + delay,
        o = O('sine', hz * n),
        g = G(0);
      const peak = level * [0, 1, 0.31, 0.075][n];
      env(
        o.frequency,
        at,
        [
          [0, 1.76 * n * hz],
          [rise * 1.5, 1.07 * n * hz],
          [span * 0.6, hz * n],
          [span, 0.79 * n * hz],
        ],
        true,
      );
      env(g.gain, at, [
        [0, 0],
        [rise, peak],
        [span * 0.34, 0.79 * peak],
        [span * 0.78, 0.35 * peak],
        [span, 0],
      ]);
      chain(o, g, bus.main);
      o.start(at);
      o.stop(at + span + 0.01);
      keep(o);
    }
  }
  // The river survives the cinematic bus. Let it get wider and brighter at the rim.
  let river = null;
  function endRiver() {
    if (!river) return;
    river.gain.gain.setTargetAtTime(0, t(), 0.045);
    for (const s of river.sources) s?.stop(t() + 0.29);
    river = null;
  }
  return (key, p) => {
    if (key === 'riftDry') {
      endRiver();
      return;
    }
    if (key === 'riftRiver') {
      const { pan, d } = hear(p);
      if (!river) {
        const gain = G(0),
          pos = P(pan),
          low = F('lowpass', 2700, 0.58);
        chain(low, pos, gain, blastIn);
        const sources = [
          play('lake', { loop: true, to: low, rate: 0.79, gain: 0.52 }),
          play('gusts', { loop: true, to: low, rate: 1.21, gain: 0.23, high: 180 }),
          play('splashfar', { loop: true, to: low, rate: 0.77, gain: 0.13, high: 510 }),
        ];
        river = { gain, pos, low, sources };
      }
      const k = 1 / (1 + (d / 22) ** 2);
      river.gain.gain.setTargetAtTime(0.57 * k, t(), 0.29);
      river.pos.pan.setTargetAtTime(0.8 * pan, t(), 0.073);
      river.low.frequency.setTargetAtTime(900 + 6300 * k, t(), 0.23);
      return;
    }
    if (key === 'riftSlip' && bus) {
      const { pan, d } = hear(p);
      const g = 0.55 / (1 + (d / 45) ** 2);
      layer('rockhit', 0, g, 0.69, pan, { low: 2600, hills: 0.09 });
      layer('rubble', 0.16, g * 0.92, 0.81, pan, { low: 4100 });
      layer('splashfar', 0.87, g * 0.65, 0.83, pan);
      return;
    }
    if (key === 'riftStop') {
      stop();
      return;
    }
    if (key === 'riftPlant') {
      stop();
      open();
      // Reserve headroom for impact, including during an indefinite hold.
      const bed = G(0.34);
      bus.main.disconnect();
      chain(bus.main, bed, blastIn);
      layer('swoosh', 0.045, 0.42, 0.78, 0.25);
      layer('knock', 0.408, 0.91, 0.71, 0.34);
      layer('rockhit', 0.425, 0.67, 0.92, 0.23);
      layer('bladering', 0.435, 0.24, 1.22, 0.28, { hills: 0.27 });
      layer('slam', 0.416, 1.28, 0.76, 0.28, { low: 3000 });
      layer('rockbreak', 0.453, 0.89, 0.85, 0.34, { low: 2700 });
      layer('nhbodyslam', 0.43, 1.05, 0.79, 0.29, { from: 0.088, low: 860 });
      bass(0.421, 52, 1.73, 0.69, 0.011);
      layer('icescrape', 0.63, 0.26, 0.7, -0.31, { rev: true, low: 4900 });
      for (const side of [-1, 1]) {
        const a = side < 0 ? 1.34 : 1.45;
        layer('snap', a, 0.84, 1.13 + side * 0.16, side * 0.54);
        layer('dgcrack', a + 0.01, 0.62, 0.83 + side * 0.1, side * 0.43);
        layer('ice4', a + 0.015, 0.78, 0.86 + side * 0.25, side * 0.5);
        layer('ice', a + 0.095, 0.42, 1.14 + side * 0.18, side * 0.69, { high: 560, hills: 0.23 });
      }
      bass(1.41, 49, 0.79, 0.59);
      layer('riftChoir', 1.83, 0.93, 0.91, 0, {
        from: 7.88,
        shape: [
          [0, 0.01],
          [0.36, 0.91],
          [3, 1],
          [4.6, 0.48],
          [6.3, 0.001],
        ],
      });
      layer('rockbreak', 1.92, 0.56, 0.63, -0.46);
      layer('stress', 2.16, 0.7, 0.8, 0.4);
      layer('braam', 2.41, 0.58, 0.84, -0.12, { low: 1650 });
      layer('creaks', 1.87, 0.55, 0.7, -0.72, { low: 2900 });
      layer('dgcreak', 2.7, 0.64, 0.56, 0.69, { low: 2450, hills: 0.12 });
      layer('lsrumble', 2.36, 0.76, 0.68, -0.16, {
        from: 7.18,
        low: 410,
        shape: [
          [0, 0.05],
          [0.52, 1],
          [2.83, 0.001],
        ],
      });
      layer('thunder', 2.53, 0.49, 0.55, -0.4);
      layer('quake', 1.86, 0.72, 0.77, 0, { loop: true, fadeIn: 0.72 });
      layer('grind', 2.02, 0.48, 0.61, -0.34, { loop: true, fadeIn: 0.64 });
      layer('gusts', 2.53, 0.47, 0.68, 0.28, { loop: true, fadeIn: 1.38 });
      layer('splashfar', 3.07, 0.46, 0.76, -0.33, { low: 3400 });
      layer('lstone', 2.65, 0.32, 0.68, 0, { loop: true, fadeIn: 1.44 });
      bass(1.94, 40, 0.94, 1.58, 0.18);
      bass(3.32, 35, 1.01, 1.73, 0.12);
    } else if (key === 'riftStrain' && bus) {
      bass(0, 37, 0.82, 1.68, 0.23);
      layer('dgcreak', 0.03, 0.49, 0.58, -0.54);
      layer('stress', 0.07, 0.73, 0.72, 0.55, {
        from: 1.58,
        low: 1700,
        shape: [
          [0, 0.02],
          [0.24, 1],
          [1.6, 0.001],
        ],
      });
      layer('lsgrowl', 0.22, 0.72, 0.64, -0.32, {
        from: 6.37,
        low: 520,
        shape: [
          [0, 0.1],
          [0.51, 1],
          [1.62, 0.001],
        ],
      });
      layer('waterhit', 0.13, 0.32, 0.56, 0.3, { low: 1200, rev: true });
      layer('lsnote', 0.07, 0.41, 0.62, 0.23, { low: 960 });
    } else if (key === 'riftBreak') {
      stop(0.115);
      open();
      // Air draws inward on the two sides and goes dead just before contact.
      for (const side of [-1, 1]) {
        layer('dgrush', 0.075, 0.85, 1.13 + side * 0.08, side * 0.74, {
          rev: true,
          low: 3100,
          shape: [
            [0, 0.05],
            [0.39, 1],
            [0.478, 0.001],
          ],
        });
        layer('rockup', 0.055, 0.52, 0.67, side * 0.58, {
          rev: true,
          from: 0.86,
          low: 930,
          shape: [
            [0, 0.01],
            [0.36, 0.83],
            [0.481, 0.001],
          ],
        });
      }
      bass(0.03, 54, 0.34, 0.48, 0.13);
    } else if (key === 'riftContact') {
      stop(0.012);
      open();
      // Triggered by the first terrain contact, even when a slow frame delays the cast.
      layer('slam', 0, 0.84, 0.65, 0, { low: 2800 });
      layer('nhhugepunch', 0, 0.82, 0.56, 0, { from: 0.096, low: 1450 });
      layer('deep', 0.006, 0.94, 0.94, 0, {
        low: 3050,
        shape: [
          [0, 1],
          [0.19, 0.82],
          [0.92, 0.001],
        ],
      });
      bass(0, 53, 1.24, 0.42, 0.009);
      layer('dgsub', 0.048, 0.84, 0.91, 0, { from: 0.06, low: 240 });
      layer('boom', 0.073, 0.96, 0.73, -0.06, { low: 870, hills: 0.17 });
      layer('braam', 0.11, 0.68, 0.76, 0, {
        low: 960,
        shape: [
          [0, 0.75],
          [0.23, 1],
          [2, 0.46],
          [4, 0.001],
        ],
      });
      layer('thunder', 0.105, 0.82, 0.53, 0.24, { from: 0.088, low: 2300, hills: 0.18 });
      for (const side of [-1, 1]) {
        const delay = side < 0 ? 0.15 : 0.29;
        layer('rockbreak', delay, 0.74, 0.48 + 0.07 * side, side * 0.58, { low: 2400 });
        layer('dgsmash', delay + 0.09, 0.61, 0.56 + 0.12 * side, side * 0.52, { low: 1380 });
        layer('grind', delay + 0.16, 0.46, 0.79, side * 0.77, {
          from: 14 + side,
          low: 1750,
          shape: [
            [0, 0.1],
            [0.39, 1],
            [2.9, 0.001],
          ],
        });
      }
      bass(0.27, 36, 0.92, 1.44, 0.075);
      layer('thunder', 0.55, 0.68, 0.42, -0.19, { from: 0.12, low: 1300 });
      layer('nhdistboom', 0.84, 0.63, 0.66, -0.4, { low: 950 });
      layer('rockup', 0.93, 0.55, 0.59, 0.56, { low: 1600 });
      layer('riftChoir', 0.61, 1.16, 0.91, 0, {
        from: 63.34,
        shape: [
          [0, 0.001],
          [0.63, 1],
          [3.7, 0.88],
          [6.8, 0.31],
          [8.1, 0.001],
        ],
      });
      layer('quake', 1.02, 0.51, 0.66, 0, {
        from: 2,
        low: 480,
        shape: [
          [0, 0.1],
          [0.31, 1],
          [3, 0.42],
          [5.4, 0.001],
        ],
      });
      bass(1.69, 41, 0.44, 1.54, 0.115);
      layer('rubble', 1.39, 0.46, 0.65, 0.46, { low: 2400 });
      layer('nhdistimpact', 1.98, 0.51, 0.58, -0.54, { low: 780 });
      layer('rockbreak', 0.81, 0.29, 0.56, -0.61, { low: 1550 });
      layer('splashfar', 1.02, 0.76, 0.61, -0.57, { low: 3600 });
      layer('gusts', 1.14, 0.44, 0.91, -0.45, {
        shape: [
          [0, 0.01],
          [0.33, 1],
          [2.4, 0.001],
        ],
      });
      layer('splashfar', 2.27, 0.56, 0.81, -0.29);
      // Distant foundation gives way after the first front has passed.
      layer('stress', 1.32, 0.54, 0.64, 0.58, {
        from: 1.52,
        low: 1400,
        shape: [
          [0, 0.08],
          [0.42, 0.87],
          [1.7, 0.001],
        ],
      });
      layer('nhdistboom', 2.53, 0.52, 0.51, 0.66, { low: 740, hills: 0.16 });
      layer('dgcrush', 2.65, 0.63, 0.59, 0.71, { low: 1820 });
      layer('rockbreak', 3.06, 0.36, 0.62, -0.43, { low: 1600 });
      layer('creaks', 4.42, 0.31, 0.7, -0.7, {
        low: 1400,
        shape: [
          [0, 0.01],
          [0.6, 0.93],
          [2.75, 0.001],
        ],
      });
      for (const [delay, pan] of [
        [2.39, -0.68],
        [3.11, 0.76],
        [3.94, -0.28],
      ]) {
        layer('nhdistboom', delay, 0.41, 0.65, pan, { low: 880, hills: 0.21 });
        layer('rubble', delay + 0.16, 0.34, 0.73, pan, { low: 1450 });
      }
      layer('nhdistimpact', 5.84, 0.31, 0.75, 0.42, { low: 650, hills: 0.24 });
      layer('bricks', 3.83, 0.22, 0.6, 0.49, { low: 2400 });
      layer('thunder', 4.08, 0.26, 0.43, -0.39, { low: 630, hills: 0.17 });
      layer('splashfar', 5.25, 0.27, 0.91, -0.26);
    }
  };
}
