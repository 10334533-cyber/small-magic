// Runs inside one fresh, paused ?sandbox&capture page via evaluateHandle.
// Only selection, lab input, camera aim, map travel and clock are scripted.
// No direct effect, drill.hit, rupture, terrain, fire or reset method calls.
export function makeSpellLab({ book, gpu, tier, fps, rate, interrupt }) {
  const l = window.lab;
  if (!l?.ready) throw Error('Sandbox failed to initialize');
  const { world, spells, air, walker, ruin, camera, drill, wizard } = l;
  const vale = world.vale ?? l.vale;
  const parts = vale?.destruction?.parts;
  const U = air.uniforms;
  const native = Boolean(ruin?.gpu || (ruin?.structure && ruin?.world && !vale?.nativeError));
  const scene = {
    tier: l.grade?.name, webgpu: Boolean(navigator.gpu), native, fallback: ruin?.fallback === true,
    nativeError: vale?.nativeError ?? null, owners: parts?.size ?? 0,
    bodies: ruin?.count ?? null, trees: world.trees?.length ?? null,
  };
  function require(test, why) {
    if (!test) throw Error(why + ' ' + JSON.stringify(scene));
  }
  require(scene.owners > 0 && !l.duel && !l.versus && !l.royale, 'Expected the full Bellwater sandbox');
  require(l.grade.fixed && scene.tier === tier, 'Wrong tier');
  require(scene.webgpu === (gpu === 'normal') && native === scene.webgpu && scene.fallback !== native, 'Wrong physics path');
  require(!l.sound && spells && drill && wizard?.body && l.me && !l.input.override, 'Missing sandbox actors/controls or sound enabled');
  require(world.state?.data && l.fire && typeof l.setInput === 'function', 'Missing capture state');
  spells.select(book.length);
  require(spells.selected === 0, 'Catalogue size changed');
  spells.select(book.length - 1);
  require(spells.selected === book.length - 1, 'Catalogue too small');

  const vec = (x, y, z) => new l.THREE.Vector3(x, y, z);
  const xyz = p => [p.x, p.y, p.z].map(n => +n.toFixed(3));
  const base = world.state.data.slice();
  const blank = l.input.read(1 / fps);
  let input = {};
  l.setInput(() => ({
    ...blank, move: { x: 0, y: 0 }, cast: !!input.down,
    pick: input.pick ?? 0, reset: !!input.reset,
    look: { x: input.dx ?? 0, y: input.dy ?? 0 },
  }));

  // Use the authored owners, so an old Meadow build, an empty map, or
  // decorations without physical supports cannot pass a destructive test.
  function building(name) {
    const owners = [...parts.values()].filter(p => p.id.startsWith(name + '/') && p.solid && !p.fixed);
    require(owners.length, 'Missing damageable parts for ' + name);
    const middle = axis => {
      const values = owners.map(p => p[axis]);
      return (Math.min(...values) + Math.max(...values)) * .5;
    };
    const x = middle('x'), z = middle('z');
    return vec(x, world.ground(x, z) + 1.75, z);
  }
  const bell = building('bellbridge/canary'), mill = building('copper/sawmill');
  scene.targets = { bellbridge: xyz(bell), mill: xyz(mill) };

  function state() {
    const marks = [0, 0, 0, 0], data = world.state.data;
    for (let i = 0; i < data.length; i++) if (data[i] !== base[i]) marks[i % 4]++;
    return {
      broken: ruin?.broken ?? 0, fallen: ruin?.fallen ?? 0, held: ruin?.held ?? 0,
      removed: vale.destruction.broken, trees: ruin?.treesDown ?? 0,
      felled: vale.vegetation?.destroyedIds?.().length ?? 0,
      stained: world.trees.filter(t => t && (t.burnt > .01 || t.frost > .01 || t.burning > .01)).length,
      fire: l.fire.burning, marks, terrain: world.bared, cuts: U.uRiftCount.value,
      flood: U.uFlood.value.w, busy: spells.busy, bound: !!l.bind?.holding, shots: l.constellation.flying + l.vermilion.count,
      down: drill.down, time: l.time.phase, grounded: walker.grounded,
    };
  }
  const initial = state();
  scene.initial = initial;
  // Allow real cosmetic tails, but never a displaced wall, scar, fire, tree,
  // active projectile, time stop or other persistent damage after recovery.
  function residue(now) {
    const mismatches = [];
    for (const field of ['broken', 'fallen', 'held', 'removed', 'trees', 'felled', 'stained', 'fire', 'terrain',
      'cuts', 'flood', 'busy', 'bound', 'shots', 'time']) {
      if (now[field] !== initial[field]) mismatches.push(field + '=' + now[field]);
    }
    if (now.marks.some(Boolean)) mismatches.push('marks=' + now.marks.join('/'));
    return mismatches;
  }
  require(!initial.broken && !initial.removed && !initial.terrain && !initial.fire && !initial.trees && !initial.felled, 'Game starts damaged');
  const phases = {
    explosion: l.blast, singularity: l.hole, tornado: l.twister, domain: spells.domain,
  };
  const aimed = new Set(['vermilion', 'constellation', 'chains', 'earth']);
  const field = new Set(['fire', 'growth', 'frost', 'time']);
  let key, effect, target, result, peak, lastFrame = 0;
  const phase = () => effect?.phase ?? null;
  function check(ok, why) {
    if (!ok && !result.failures.includes(why)) result.failures.push(why);
  }
  function note(name, value) {
    if (Number.isFinite(value)) peak[name] = Math.max(peak[name] ?? 0, value);
  }
  function sample() {
    const ph = phase();
    if (ph && ph !== result.phases.at(-1)) result.phases.push(ph);
    if (spells.cast.key !== key) throw Error('Selected ' + key + ' but cast ' + spells.cast.key);
    const p = camera.position;
    if (!Number.isFinite(p.x + p.y + p.z + camera.fov + walker.feet.x + walker.feet.y + walker.feet.z)) throw Error('Non-finite camera or player');
    if (aimed.has(key) && drill.down && !result.before.down) peak.knockdown = 1;
    switch (key) {
      case 'fire': note('bolts', spells.bolts.length); note('glare', spells.glare); break;
      case 'frost':
      case 'growth': if (spells.cast.pour === key && spells.cast.target) peak.poured = 1; break;
      case 'wind': note('gust', U.uGust.value.w); note('reach', U.uGustTail.value); break;
      case 'time': note('rewind', l.time.back); break;
      case 'constellation': note('written', effect.written); note('flying', effect.flying); break;
      case 'vermilion': note('flying', effect.count); note('used', effect.clip - effect.left); break;
      case 'earth': {
        const pillars = effect.pillars;
        note('dragons', pillars.filter(p => p.dragon).length);
        if (pillars.some(p => p.done || p.falling)) peak.landed = 1;
        break;
      }
      case 'chains': note('lift', l.bind.lift); break;
      case 'cleave': note('stroke', effect.charge); break;
      case 'domain': note('cuts', effect.made); if (effect.wet) peak.wet = 1; break;
      case 'gaze': note('beats', effect.beats); break;
      case 'smite': note('strokes', effect.strokes); break;
      case 'tornado': note('power', effect.power); break;
      case 'singularity': note('radius', effect.radius); break;
      case 'doom': note('radius', effect.radius); note('strength', effect.strength); break;
      case 'rift': note('fold', Math.abs(effect.fold.x)); break;
    }
  }

  // Pace the writes and return to the event loop after every draw. This lets
  // native physics readbacks and Rift workers make real progress.
  async function tick(action = {}, record = true) {
    const ms = 1000 / rate - (performance.now() - lastFrame);
    await new Promise(resolve => setTimeout(resolve, Math.max(0, Math.ceil(ms))));
    lastFrame = performance.now();
    input = action;
    l.step(1 / fps);
    if (record) { result.frames++; sample(); }
  }
  const frames = seconds => Math.max(1, Math.ceil(fps * seconds));
  async function play(seconds, action = {}, record = true) {
    const count = frames(seconds);
    for (let i = 0; i < count; i++) await tick(typeof action === 'function' ? action(i, count) : action, record);
  }
  async function until(ok, seconds, action, why) {
    for (let i = 0; i < frames(seconds); i++) {
      if (ok()) return;
      await tick(typeof action === 'function' ? action(i) : action);
    }
    if (!ok()) throw Error('Timed out waiting for ' + why + ', phase=' + phase());
  }
  const hold = { down: true };
  const waitPhase = (to, seconds, action = {}) => until(() => phase() === to, seconds, action, to);
  const need = (...names) => names.forEach(name => check(result.phases.includes(name), 'Missing phase ' + name));
  function face(point) {
    const diff = point.clone().sub(camera.position);
    l.follow.yaw = Math.atan2(diff.x, diff.z);
    l.follow.pitch = -Math.atan2(diff.y, Math.hypot(diff.x, diff.z));
  }
  function track(down) {
    const chest = wizard.body.position.clone();
    chest.y += drill.down ? .3 : 1.15;
    face(chest);
    return { down };
  }
  function patchOfGrass(x, z) {
    let best = -Infinity, pick;
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, u = x + Math.sin(a) * 6.5, v = z + Math.cos(a) * 6.5;
      const h = world.ground(u, v);
      if (h < world.waterAt(u, v) + .12) continue;
      const score = world.grassAt(u, v) - Math.abs(h - world.ground(x, z)) * .12;
      if (score > best) { best = score; pick = vec(u, h, v); }
    }
    require(pick, 'No dry ground in range of Frost');
    return pick;
  }
  async function position() {
    const useMill = ['smite', 'lodestar', 'red', 'time'].includes(key);
    input = {};
    require(useMill ? vale.travel('copper', 'cataract') : vale.travel('bellbridge', 'merchant'), 'Map travel failed');
    const { x, z } = walker.feet;
    target = aimed.has(key) ? wizard.body.position.clone() : field.has(key) ? patchOfGrass(x, z) : (useMill ? mill : bell).clone();
    if (key === 'cleave') target.y -= 1.35;
    spells.select(book.indexOf(key));
    l.follow.yaw = Math.atan2(target.x - x, target.z - z);
    l.follow.pitch = .05;
    await tick({}, false);
    for (let i = 0; i < frames(1.6); i++) {
      if (aimed.has(key)) track(false);
      else if (key === 'gather') face(camera.position.clone().add(U.uSun.value));
      else face(target);
      await tick({}, false);
      if (i >= frames(.18) && walker.grounded && spells.cooldown <= 0 && (!aimed.has(key) || !drill.down)) break;
    }
    if (spells.cast.key !== key || spells.selected !== book.indexOf(key)) throw Error('Book index mismatch, found ' + spells.cast.key);
    if (!walker.grounded) throw Error('Could not settle at cast position');
    if (spells.cooldown > 0) throw Error('Cast still on cooldown');
    result.from = xyz(walker.feet);
    result.aim = xyz(target);
    result.before = state();
    const left = residue(result.before);
    if (left.length) throw Error('Contaminated baseline: ' + left.join(', '));
  }

  async function exercise() {
    switch (key) {
      case 'fire':
        await play(1.05, hold);
        await until(() => peak.bolts && !spells.bolts.length, 2.5, {}, 'Fire impact');
        await play(.14);
        check(peak.glare > 0 || l.fire.burning > 0, 'No burst or ignition');
        break;
      case 'frost':
      case 'growth':
        await play(1.05, hold);
        check(peak.poured, 'No pour on target');
        break;
      case 'wind':
        await play(1.45, hold);
        await play(.62);
        check(peak.gust > .1 && peak.reach > 2, 'Wind did not travel');
        break;
      case 'time': {
        // Idle frames aren't logged. R suppresses history for 2.5 seconds,
        // so let that expire, then freeze some grass with a real Frost cast.
        await play(2.6, {}, false);
        spells.select(book.indexOf('frost'));
        await play(.85, hold, false);
        await play(.18, {}, false);
        const frost = () => {
          let total = 0;
          for (let i = 1; i < base.length; i += 4) {
            const changed = world.state.data[i] - base[i];
            if (changed > 0) note('cell', (i - 1) / 4);
            total += changed;
          }
          return total;
        };
        peak.frostBefore = frost();
        peak.entries = l.time.entries;
        check(peak.frostBefore > 0 && peak.entries > 1 && peak.cell > 65535, 'Missing far-field Frost history for Time');
        spells.select(book.indexOf(key));
        await tick();
        // Tap to stop, hold to rewind, release to freeze, tap to resume.
        await tick(hold);
        await tick();
        const stopped = U.uNow.value;
        await play(.18);
        check(phase() === 'still' && U.uNow.value === stopped, 'Clock did not stop');
        await until(() => peak.rewind > 0 && U.uNow.value < stopped - .62, 2.2, hold, 'clock reversal');
        peak.frostAfter = frost();
        check(peak.frostAfter < peak.frostBefore, 'Clock reversed but the frost did not');
        await tick();
        await tick(hold);
        await tick();
        need('still', 'back');
        check(phase() === 'idle', 'Time did not resume');
        break;
      }
      case 'cleave':
        await tick(hold);
        await play(.18);
        await tick({ dx: -.45, dy: -.13 });
        await tick(hold);
        await play(.55, (_, n) => ({ down: true, dx: .9 / n, dy: .26 / n }));
        await tick();
        check(effect.laid, 'No Cleave line laid');
        await tick(hold);
        await tick();
        await play(.8);
        need('aim', 'draw', 'strike');
        break;
      case 'constellation':
        await tick(track(true));
        await play(.65, (i, n) => {
          const angle = j => 2 * Math.PI * j / n;
          return { down: true, dx: .29 * (Math.sin(angle(i + 1)) - Math.sin(angle(i))),
            dy: .19 * (Math.cos(angle(i + 1)) - Math.cos(angle(i))) };
        });
        await until(() => peak.flying > 0, 1, {}, 'volley');
        await play(.26);
        check(peak.written >= 2, 'Only a single circle was written');
        need('draw');
        break;
      case 'vermilion':
        // Six actual hits within 2.5s knock down the practising wizard.
        for (let n = 0; n < 10 && !peak.knockdown; n++) {
          await play(.07, () => track(true));
          await play(.055, () => track(false));
        }
        await play(.36);
        check(peak.used >= 6 && peak.knockdown, 'Volley failed to knock down target');
        break;
      case 'earth':
        // Start the marks on the ground, then release with the wizard in sight.
        l.follow.pitch = .4;
        await play(.47, (_, n) => ({ down: true, dx: .54 / n }));
        await play(.23, () => track(true));
        await tick(track(false));
        await until(() => peak.dragons && (peak.landed || peak.knockdown), 5, {}, 'dragon impact');
        need('draw');
        break;
      case 'chains':
        await tick(track(true));
        await until(() => l.bind.on && l.bind.lift > 1, 1.6, {}, 'wizard lifted');
        check(peak.lift > 1, 'Chains failed to hold target');
        break;
      case 'singularity':
        await play(2.7, hold);
        await waitPhase('burst', 1.7);
        await play(.43);
        need('open', 'shut', 'burst');
        check(peak.radius > .2, 'No open singularity');
        break;
      case 'tornado':
        await waitPhase('live', 3, hold);
        await play(1.2, (_, n) => ({ down: true, dx: -.15 / n }));
        await tick();
        need('gather', 'live', 'lift');
        check(peak.power > .9, 'Funnel never reached ground');
        break;
      case 'gaze':
        await play(2.75, hold);
        await tick();
        need('open');
        check(peak.beats > 0, 'Gaze never applied pressure');
        break;
      case 'smite':
        await play(2.35, () => { face(target); return hold; });
        await waitPhase('after', 5);
        await play(.36);
        need('charge', 'planted', 'after');
        break;
      case 'explosion':
        await waitPhase('boom', 4.3, hold);
        await play(.83);
        need('gather', 'fall', 'boom');
        break;
      case 'zenith':
      case 'nadir':
        await waitPhase('aloft', 7, hold);
        await play(.84, () => {
          // The cinematic camera moves independently of the caster.
          const dx = target.x - walker.feet.x, dz = target.z - walker.feet.z;
          l.follow.yaw = Math.atan2(dx, dz);
          l.follow.pitch = Math.atan2(walker.feet.y + 1.66 - target.y, Math.hypot(dx, dz));
          return hold;
        });
        await waitPhase('after', 7);
        await play(.74);
        need('form', 'rise', 'aloft', key === 'zenith' ? 'flight' : 'dive', 'after');
        break;
      case 'gather':
        await waitPhase('gather', 4, hold);
        await play(1.8, hold);
        await waitPhase('after', 6, () => { face(effect.ground); return {}; });
        await play(.83);
        need('rise', 'gather', 'hush', 'fall', 'after');
        break;
      case 'domain':
        await waitPhase('choose', 1, hold);
        await tick({ down: true, pick: 1 }); // the d-pad's right choice, fast Shrine
        await waitPhase('live', 5);
        await play(1.1);
        need('choose', 'live');
        check(effect.kind === 'shrine' && peak.wet && peak.cuts > 0, 'Fast Shrine did not flood and cut');
        break;
      case 'doom':
        await tick(hold);
        await waitPhase('pull', 15);
        await until(() => peak.strength > .18 && peak.radius > 3, 7, {}, 'Doom pulling the world');
        need('say', 'ask', 'pull');
        break;
      case 'lodestar':
        await waitPhase('out', 1, hold);
        await play(2, (_, n) => ({ down: true, dx: .12 / n }));
        await waitPhase('after', 1.5);
        await play(.46);
        need('wind', 'out', 'crush', 'after');
        break;
      case 'red':
        await waitPhase('pin', 2, hold);
        await waitPhase('burst', 3);
        await play(.16);
        need('wind', 'pin', 'fly', 'burst');
        break;
      case 'purple':
        await waitPhase('pin', 6, hold);
        await waitPhase('after', 7);
        await play(.52);
        need('wind', 'pin', 'snap', 'flight', 'after');
        break;
      case 'rift': {
        await waitPhase('hold', 7, hold);
        const from = effect.heading;
        await play(.46, (_, n) => ({ down: true, dx: .12 / n, dy: .13 / n }));
        check(Math.abs(effect.heading - from) > .02, 'Steering ignored');
        await waitPhase('after', 2);
        await until(() => U.uRiftCount.value > 0, 3, {}, 'terrain scar');
        await play(1.1);
        need('wind', 'hold', 'after');
        break;
      }
      default: throw Error('No case for ' + key);
    }
  }

  async function cast(name) {
    key = name;
    effect = phases[key] ?? l[key];
    peak = {};
    result = { key, index: book.indexOf(key), frames: 0, phases: [], peak, failures: [] };
    try {
      await position();
      if (interrupt && key === 'explosion') {
        await waitPhase('fall', 4, hold);
        const test = result.interruption = { phases: result.phases.splice(0), flight: state() };
        const restored = await recover();
        test.reset = restored.state;
        for (const reason of restored.failures) check(false, 'Interrupted Explosion: ' + reason);
        if (!restored.clean) throw Error('Explosion persisted after interrupt');
        await position();
      }
      await exercise();
    } catch (e) {
      check(false, String(e.stack || e).slice(0, 650));
    }
    const d = result.damage = state();
    if (key === 'frost' || key === 'growth') check(d.marks[key === 'frost' ? 1 : 3] > 0, 'No change in the expected grass channel');
    const buildingDamage = d.broken > initial.broken || d.removed > initial.removed;
    const damage = buildingDamage || d.fallen > initial.fallen || d.trees > initial.trees || d.felled > initial.felled ||
      d.terrain > initial.terrain || d.fire > initial.fire || d.marks.some(Boolean);
    if (['explosion', 'rift', 'purple'].includes(key)) check(buildingDamage, 'No broken structure or weld');
    if (['explosion', 'rift'].includes(key)) check(d.terrain > 0, 'Missing terrain edits');
    if (['cleave', 'smite', 'gaze', 'domain', 'red', 'nadir', 'zenith', 'lodestar', 'gather'].includes(key)) {
      check(damage, 'No damage to the environment');
    }
    if (l.renderer.getContext().isContextLost()) check(false, 'Lost rendering context');
    for (const name of Object.keys(peak)) peak[name] = +peak[name].toFixed(3);
    return result;
  }
  // Exercise the actual Time controls, including releasing the rewind and
  // resuming live simulation. A reset alone would hide a stale cut or weld.
  async function rewind() {
    await play(({rift:5, purple:4, nadir:6, zenith:5})[key] ?? 3, {}, false);
    const snapshot = () => {
      const native = ruin?.memory?.native;
      return {
        ...state(), entries:l.time.entries, halves:native?.halves.length ?? 0,
        detached:[...parts.values()].filter(p => p.detached).length,
        boiled:world.boilTex?.image?.data?.reduce((s,v) => s + (v > 0),0) ?? 0,
        valid:!native || (native.pos.every(Number.isFinite) && native.rot.every(Number.isFinite)),
      };
    };
    const before = snapshot(), failures = [];
    if (!before.entries) failures.push('No rewind history');
    spells.select(book.indexOf('time'));
    await play(.2,{},false);
    const hold = seconds => play(seconds,{down:true},false);
    const press = async () => { await tick({down:true},false); await play(.18,{},false); };
    await press();
    await hold(.83);
    const during = snapshot();
    for (let i = 0; i < frames(15) && l.time.entries && l.time.phase === 'back'; i++) await tick({down:true},false);
    const end = snapshot();
    if (end.entries) failures.push('Time did not reach the beginning');
    await play(.1,{},false);
    await press();
    await play(3,{},false);
    const after = snapshot(), remaining = residue(after);
    if (after.detached || after.halves || after.boiled || !after.valid) failures.push('Unrestored terrain or pieces');
    if (remaining.length) failures.push('Rewind residue: ' + remaining.join(', '));
    return { before, during, end, after, failures };
  }
  async function recover() {
    const failures = [];
    // One complete reset edge through main.js input.read, independent of the
    // keyboard shortcut disabled in capture. It must actually engage reset.
    await tick({ reset: true }, false);
    const cooldown = spells.cooldown;
    if (!(cooldown > .25 && cooldown <= .401)) failures.push('Reset cooldown not observed: ' + cooldown);
    await play(.76, {}, false);
    const now = state();
    const remaining = residue(now);
    if (phase() && phase() !== 'idle') remaining.push('active phase ' + phase());
    if (spells.casting || spells.cast.holding || spells.cast.pour || spells.primed || effect?.locked) remaining.push('cast or control lock');
    const field = { hole: U.uHole.value.w, twist: U.uTwist.value.w, shock: U.uShock.value.w,
      push2: U.uPush.value[2].w, push3: U.uPush.value[3].w };
    for (const [name, value] of Object.entries(field)) if (value !== 0) remaining.push(name + '=' + value);
    if (l.time.entries !== 0) remaining.push('pre-reset history=' + l.time.entries);
    if (remaining.length) failures.push('Dirty reset: ' + remaining.join(', '));
    return { state: now, failures, clean: !remaining.length };
  }
  return { scene, cast, rewind, recover };
}
