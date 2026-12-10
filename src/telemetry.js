const STORE_KEY = 'grimoire.telemetry';
const DISABLED_FLAGS = ['capture', 'patch-test', 'nopad', 'shot', 'nosound', 'nomusic', 'asleep'];
const TIME_MARKS = [
  [30, 's30'],
  [60, 'm1'],
  [120, 'm2'],
  [180, 'm3'],
  [240, 'm4'],
  [300, 'm5'],
  [600, 'm10'],
  [1200, 'm20'],
];

const utcDay = () => new Date().toISOString().slice(0, 10);

function readSaved(today) {
  let priorExists = false;
  try {
    priorExists = Boolean(
      localStorage.getItem('small-magic.mahoraga')
      || localStorage.getItem('grimoire.bests')
      || localStorage.getItem('grimoire.bar')
      || localStorage.getItem('small-magic.last'),
    );
  } catch {
    priorExists = false;
  }
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  } catch {
    raw = null;
  }
  if (!raw || typeof raw !== 'object') {
    return {
      v: 1,
      day: today,
      days: 1,
      returning: priorExists,
      activeSec: 0,
      visibleSec: 0,
      milestones: {},
      sessionsToday: 1,
      entryKey: '',
      signedSec: 0,
      converted: false,
    };
  }
  const sameDay = raw.day === today;
  const days = sameDay ? Math.max(1, Number(raw.days) || 1) : Math.max(1, Number(raw.days) || 1) + 1;
  return {
    v: 1,
    day: today,
    days,
    returning: Boolean(!sameDay || days > 1 || raw.returning),
    activeSec: sameDay ? Math.max(0, Number(raw.activeSec) || 0) : 0,
    visibleSec: sameDay ? Math.max(0, Number(raw.visibleSec) || 0) : 0,
    milestones: sameDay && raw.milestones && typeof raw.milestones === 'object' ? { ...raw.milestones } : {},
    sessionsToday: sameDay ? Math.max(0, Number(raw.sessionsToday) || 0) + 1 : 1,
    entryKey: sameDay && typeof raw.entryKey === 'string' ? raw.entryKey : '',
    signedSec: sameDay ? Math.max(0, Number(raw.signedSec) || 0) : 0,
    converted: sameDay ? Boolean(raw.converted) : false,
  };
}

function makeEntry(mode, boss, map) {
  const m = mode || 'dummy';
  const pl = map || 'meadow';
  return m === 'boss' && boss ? `boss:${boss}:${pl}` : `${m}:none:${pl}`;
}

function cleanLang(raw) {
  const s = String(raw || 'en').slice(0, 2).toLowerCase();
  return s === 'zh' || s === 'es' ? s : 'en';
}

function createNoopTelemetry() {
  const snap = () => ({
    enabled: false,
    day: utcDay(),
    returning: false,
    signedIn: false,
    transport: 'disabled',
    stage: 'disabled',
    entryKey: '',
    activeSec: 0,
    visibleSec: 0,
    countedToday: false,
    milestones: {},
    fights: [],
    spells: { casts: {}, selects: {}, bookOpens: 0, barEdits: 0 },
    tech: {},
    sentPulses: 0,
    lastPulse: null,
  });
  return {
    get enabled() { return false; },
    stage() {},
    choose() {},
    worldReady() {},
    loadFailed() {},
    playStart() {},
    fightStart() {},
    fightPhase2() {},
    fightEnd() {},
    rematch() {},
    quitFight() {},
    signInClick() {},
    signInResult() {},
    runtimeError() {},
    onMilestone() { return () => {}; },
    cast() {},
    selectSpell() {},
    bookOpen() {},
    barEdit() {},
    device() {},
    view() {},
    downgrade() {},
    frame() {},
    activity() {},
    useRoom() {},
    stay() {},
    flush() {},
    snapshot: snap,
  };
}

function createTelemetry() {
  const q = new URLSearchParams(location.search);
  if (DISABLED_FLAGS.some((f) => q.has(f))) return createNoopTelemetry();

  const state = readSaved(utcDay());
  const persist = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {}
  };
  persist();

  let stage = 'launcher';
  let stageAt = performance.now();
  let lastInputAt = performance.now();
  let entered = false;
  let readySent = false;
  let playSent = false;
  let curDevice = '';
  let curView = '';
  let curGrade = '';
  let curMode = '';
  let curBoss = '';
  let curMap = 'meadow';
  let curLang = cleanLang(document.documentElement.lang);

  let dActive = 0;
  let dVisible = 0;
  let pendingEvents = [];
  let spellCasts = {};
  let spellSelects = {};
  let bookOpens = 0;
  let barEdits = 0;
  let spellDirty = false;

  const fightsLog = [];
  const totalCasts = {};
  const totalSelects = {};
  let totalBookOpens = 0;
  let totalBarEdits = 0;
  let downgradesCount = 0;
  let loadMsVal = 0;

  let soloRoom = null;
  let sharedRoom = null;
  let connecting = false;
  let signedIn = false;
  let sentPulses = 0;
  let lastPulse = null;
  let lastMoveAt = 0;
  let lastFlushAt = performance.now();
  let saveCounter = 0;

  let fpsFrames = 0;
  let fpsSum = 0;
  let fpsSamples = 0;
  let trackedEvents = 0;
  let chosenAt = 0;
  let staying = false;
  const signInLog = [];
  let errorCount = 0;
  const hearers = new Set();
  const emit = (key) => {
    for (const fn of hearers) {
      try { fn(key); } catch {}
    }
  };

  const track = (name, props) => {
    if (trackedEvents >= 180) return;
    trackedEvents += 1;
    try {
      window.patch?.track?.(name, props);
    } catch {}
  };

  const queueEvent = (ev) => {
    if (pendingEvents.length < 30) pendingEvents.push(ev);
  };

  const packSpellsIntoEvents = () => {
    if (!spellDirty) return;
    queueEvent({ t: 'spells', casts: spellCasts, selects: spellSelects, book: bookOpens, bar: barEdits });
    spellCasts = {};
    spellSelects = {};
    bookOpens = 0;
    barEdits = 0;
    spellDirty = false;
  };

  const activeRoom = () => sharedRoom || soloRoom;

  const flush = (urgent = false, final = false, bye = false) => {
    const today = utcDay();
    if (state.day !== today) {
      state.day = today;
      state.days += 1;
      state.returning = true;
      state.activeSec = 0;
      state.visibleSec = 0;
      state.milestones = {};
      state.sessionsToday = 1;
      state.entryKey = '';
      state.signedSec = 0;
      state.converted = false;
      dActive = 0;
      dVisible = 0;
    }
    if (urgent || final) packSpellsIntoEvents();
    const room = activeRoom();
    if (!room) {
      persist();
      return false;
    }
    if (!urgent && !final && dActive === 0 && dVisible === 0 && pendingEvents.length === 0) return false;
    const payload = {
      __tel: 1,
      da: dActive,
      dv: dVisible,
      stage,
      entry: state.entryKey,
      returning: state.returning,
      si: signedIn,
      cv: Boolean(state.converted),
      u: Boolean(urgent),
      final: Boolean(final),
      bye: Boolean(bye),
      ev: pendingEvents.splice(0, 20),
    };
    try {
      room.send(payload);
      dActive = 0;
      dVisible = 0;
      lastFlushAt = performance.now();
      sentPulses += 1;
      lastPulse = payload;
      persist();
      return true;
    } catch {
      if (payload.ev.length && pendingEvents.length < 25) {
        pendingEvents = payload.ev.concat(pendingEvents).slice(0, 30);
      }
      return false;
    }
  };

  const syncPlayerAndConnect = async () => {
    if (connecting || sharedRoom || soloRoom) return;
    const patch = window.patch;
    if (!patch?.rooms) return;
    connecting = true;
    try {
      const me = await patch.getPlayer?.().catch(() => null);
      signedIn = Boolean(me?.id);
      const onPatchHost = /\.patchusercontent\.com$/i.test(location.hostname);
      if (!onPatchHost && !signedIn) return;
      const room = await patch.rooms.create({ max: 1, listed: false, keep: 0 });
      soloRoom = room;
      room.on?.('close', () => {
        if (soloRoom === room) soloRoom = null;
      });
      flush(true, false);
    } catch {
    } finally {
      connecting = false;
    }
  };

  syncPlayerAndConnect();
  window.patch?.addEventListener?.('playerchange', () => {
    window.patch.getPlayer?.().then((me) => {
      signedIn = Boolean(me?.id);
      if (!activeRoom()) syncPlayerAndConnect();
      else flush(true, false);
    }).catch(() => {});
  });

  const markActivity = () => {
    lastInputAt = performance.now();
  };
  for (const evName of ['keydown', 'pointerdown', 'touchstart', 'wheel']) {
    addEventListener(evName, markActivity, { passive: true, capture: true });
  }
  addEventListener('pointermove', () => {
    const now = performance.now();
    if (now - lastMoveAt > 2000) {
      lastMoveAt = now;
      lastInputAt = now;
    }
  }, { passive: true, capture: true });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flush(true, true);
    } else {
      lastInputAt = performance.now();
    }
  });
  addEventListener('pagehide', () => {
    let signing = false;
    try { signing = Boolean(localStorage.getItem('grimoire.signin')); } catch {}
    flush(true, true, !staying && !signing);
  });

  setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    const now = performance.now();
    state.visibleSec += 1;
    dVisible += 1;
    const engaged = (now - lastInputAt <= 90000) || (stage === 'loading' && now - stageAt <= 30000);
    if (engaged) {
      state.activeSec += 1;
      dActive += 1;
      if (signedIn) state.signedSec += 1;
    }
    let hitMilestone = false;
    const heard = [];
    for (const [sec, key] of TIME_MARKS) {
      if (state.activeSec >= sec && !state.milestones[key]) {
        state.milestones[key] = true;
        hitMilestone = true;
        heard.push(key);
        if (key === 'm1' || key === 'm3' || key === 'm5') {
          const evName = key === 'm5' ? 'counted_play_5m' : `stay_${key === 'm1' ? '1m' : '3m'}`;
          track(evName, {
            active_s: state.activeSec,
            visible_s: state.visibleSec,
            mode: curMode || 'dummy',
            boss: curBoss || 'none',
            map: curMap || 'meadow',
            signed_in: signedIn,
          });
        }
      }
    }
    if (state.visibleSec >= 300 && !state.milestones.vis5m) {
      state.milestones.vis5m = true;
      hitMilestone = true;
    }
    if (state.signedSec >= 300 && !state.milestones.s5m) {
      state.milestones.s5m = true;
      hitMilestone = true;
      heard.push('s5m');
      track('counted_play_signed', { mode: curMode || 'dummy', boss: curBoss || 'none', map: curMap || 'meadow' });
    }
    for (const key of heard) emit(key);
    saveCounter += 1;
    if (hitMilestone) {
      flush(true, false);
      saveCounter = 0;
    } else {
      if (saveCounter >= 5) {
        persist();
        saveCounter = 0;
      }
      if (dActive >= 45 || now - lastFlushAt >= 45000) {
        packSpellsIntoEvents();
        flush(false, false);
      }
    }
  }, 1000);

  const ensureEnter = (opts = {}) => {
    if (entered) return;
    entered = true;
    const mode = opts.mode || curMode || 'dummy';
    const boss = opts.boss ?? curBoss ?? '';
    const map = opts.map || curMap || 'meadow';
    const dev = opts.device || curDevice || 'keys';
    const lang = cleanLang(opts.lang || document.documentElement.lang);
    curMode = mode;
    curBoss = boss;
    curMap = map;
    curDevice = dev;
    curLang = lang;
    state.entryKey = makeEntry(mode, boss, map);
    queueEvent({ t: 'enter', entry: state.entryKey, mode, map, device: dev, lang, quick: Boolean(opts.quick) });
    track('session_enter', {
      mode,
      boss: boss || 'none',
      map,
      device: dev,
      lang,
      returning: state.returning,
    });
    persist();
    flush(true, false);
  };

  return {
    get enabled() { return true; },
    stage(name, info = {}) {
      stage = name;
      stageAt = performance.now();
      if (info.mode) curMode = info.mode;
      if (info.boss !== undefined) curBoss = info.boss || '';
      if (info.map) curMap = info.map;
      if (info.grade) curGrade = info.grade;
      if (info.lang) curLang = cleanLang(info.lang);
      if (info.phone && !curDevice) curDevice = 'touch';
      if (name === 'loading') ensureEnter(info);
      else persist();
    },
    choose({ mode, boss, map, device, quick }) {
      chosenAt = performance.now();
      curMode = mode || 'dummy';
      curBoss = boss || '';
      curMap = map || 'meadow';
      if (device) curDevice = device;
      stage = 'loading';
      stageAt = performance.now();
      ensureEnter({ mode: curMode, boss: curBoss, map: curMap, device: curDevice, quick: Boolean(quick) });
    },
    worldReady({ loadMs, grade, phone, mode, boss, map }) {
      if (readySent) return;
      readySent = true;
      loadMsVal = Math.max(0, Math.round(chosenAt ? performance.now() - chosenAt : loadMs || 0));
      if (grade) curGrade = grade;
      if (mode) curMode = mode;
      if (boss !== undefined) curBoss = boss || '';
      if (map) curMap = map;
      queueEvent({ t: 'ready', ms: loadMsVal, grade: curGrade });
      track('world_ready', { load_ms: loadMsVal, grade: curGrade || 'auto', phone: Boolean(phone) });
      flush(true, false);
    },
    loadFailed(why = 'error') {
      queueEvent({ t: 'loadFailed', why: String(why).slice(0, 24) });
      track('load_failed', { why: String(why).slice(0, 40) });
      flush(true, false);
    },
    playStart({ device, third, mode, boss, map, lang }) {
      stage = 'play';
      stageAt = performance.now();
      lastInputAt = stageAt;
      if (device) curDevice = device;
      if (mode) curMode = mode;
      if (boss !== undefined) curBoss = boss || '';
      if (map) curMap = map;
      if (lang) curLang = cleanLang(lang);
      curView = third ? 'third' : 'first';
      ensureEnter({ mode: curMode, boss: curBoss, map: curMap, device: curDevice, lang: curLang });
      if (!playSent) {
        playSent = true;
        queueEvent({ t: 'view', view: curView });
        flush(true, false);
      }
    },
    fightStart(boss, ally) {
      if (!boss) return;
      lastInputAt = performance.now();
      queueEvent({ t: 'fightStart', boss, ally: Boolean(ally) });
      flush(false, false);
    },
    fightPhase2(boss) {
      if (!boss) return;
      queueEvent({ t: 'fightP2', boss });
    },
    fightEnd({ boss, outcome, time, hpDealtPct, phase2, ally }) {
      if (!boss) return;
      const t = Math.round(Number(time) || 0);
      const hpPct = Math.max(0, Math.min(100, Math.round(Number(hpDealtPct) || 0)));
      const rec = { boss, outcome, time: t, hpPct, phase2: Boolean(phase2), ally: Boolean(ally) };
      fightsLog.push(rec);
      queueEvent({ t: 'fightEnd', ...rec });
      track('fight_ended', {
        boss,
        outcome,
        time_s: t,
        phase2: Boolean(phase2),
        ally: Boolean(ally),
        hp_dealt_pct: hpPct,
      });
      flush(true, false);
    },
    rematch(boss) {
      if (!boss) return;
      queueEvent({ t: 'rematch', boss });
      flush(true, false);
    },
    quitFight(boss) {
      if (!boss) return;
      queueEvent({ t: 'quit', boss });
      flush(true, false);
    },
    signInClick(where = 'menu') {
      const w = String(where || 'menu').slice(0, 24);
      queueEvent({ t: 'signInClick', where: w });
      track('signin_clicked', { where: w });
      flush(true, false);
    },
    signInResult(where = 'menu', ok = false) {
      const w = String(where || 'menu').slice(0, 24);
      if (ok) {
        state.converted = true;
        signedIn = true;
      }
      if (signInLog.length < 20) signInLog.push({ where: w, ok: Boolean(ok) });
      queueEvent({ t: 'signInResult', where: w, ok: Boolean(ok) });
      track('signin_result', { where: w, ok: Boolean(ok) });
      flush(true, false);
    },
    runtimeError(why = 'error') {
      errorCount += 1;
      if (errorCount > 3) return;
      queueEvent({ t: 'runtimeError', why: String(why).slice(0, 24), first: errorCount === 1 });
      if (errorCount === 1) track('runtime_error', { why: String(why).slice(0, 40), stage });
    },
    onMilestone(fn) {
      if (typeof fn !== 'function') return () => {};
      hearers.add(fn);
      return () => hearers.delete(fn);
    },
    cast(spellKey) {
      if (!spellKey) return;
      spellCasts[spellKey] = (spellCasts[spellKey] || 0) + 1;
      totalCasts[spellKey] = (totalCasts[spellKey] || 0) + 1;
      spellDirty = true;
    },
    selectSpell(spellKey) {
      if (!spellKey) return;
      spellSelects[spellKey] = (spellSelects[spellKey] || 0) + 1;
      totalSelects[spellKey] = (totalSelects[spellKey] || 0) + 1;
      spellDirty = true;
    },
    bookOpen() {
      bookOpens += 1;
      totalBookOpens += 1;
      spellDirty = true;
    },
    barEdit() {
      barEdits += 1;
      totalBarEdits += 1;
      spellDirty = true;
    },
    device(d) {
      if (!d || d === curDevice) return;
      curDevice = d;
      queueEvent({ t: 'device', device: d });
    },
    view(third) {
      const v = third ? 'third' : 'first';
      if (v === curView) return;
      curView = v;
      queueEvent({ t: 'view', view: v });
    },
    downgrade(gradeName) {
      curGrade = gradeName || curGrade;
      downgradesCount += 1;
      queueEvent({ t: 'downgrade', grade: curGrade });
    },
    frame(dt) {
      if (fpsSamples >= 3 || dt <= 0 || dt > 0.5) return;
      fpsFrames += 1;
      fpsSum += dt;
      if (fpsFrames < 1800) return;
      const fps = fpsFrames / Math.max(0.001, fpsSum);
      fpsFrames = 0;
      fpsSum = 0;
      fpsSamples += 1;
      const bucket = fps >= 55 ? 'f60' : fps >= 28 ? 'f30' : 'low30';
      queueEvent({ t: 'fps', bucket });
    },
    activity: markActivity,
    useRoom(room) {
      if (room === sharedRoom) return;
      sharedRoom = room || null;
      if (sharedRoom && soloRoom) {
        const old = soloRoom;
        soloRoom = null;
        try { old.leave(); } catch {}
      }
      if (!sharedRoom && !soloRoom) syncPlayerAndConnect();
      else if (sharedRoom) flush(true, false);
    },
    stay() { staying = true; },
    flush,
    snapshot() {
      return {
        enabled: true,
        day: state.day,
        days: state.days,
        returning: state.returning,
        signedIn,
        transport: sharedRoom ? 'duel-room' : soloRoom ? 'patch-room' : 'local',
        stage,
        entryKey: state.entryKey,
        activeSec: state.activeSec,
        visibleSec: state.visibleSec,
        signedSec: state.signedSec,
        countedToday: state.signedSec >= 300,
        runtimeErrors: errorCount,
        signIns: signInLog.slice(),
        milestones: { ...state.milestones },
        fights: fightsLog.slice(),
        spells: {
          casts: { ...totalCasts },
          selects: { ...totalSelects },
          bookOpens: totalBookOpens,
          barEdits: totalBarEdits,
        },
        tech: {
          device: curDevice,
          grade: curGrade,
          view: curView,
          lang: curLang,
          loadMs: loadMsVal,
          downgrades: downgradesCount,
        },
        sentPulses,
        lastPulse,
      };
    },
  };
}

export const telemetry = globalThis.__grimoireTelemetry ?? (globalThis.__grimoireTelemetry = createTelemetry());
