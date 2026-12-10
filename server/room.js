const B_VISIT = 1;
const B_ENTER = 2;
const B_READY = 4;
const B_PLAY = 8;
const B_30S = 16;
const B_1M = 32;
const B_2M = 64;
const B_3M = 128;
const B_4M = 256;
const B_5M = 512;
const B_10M = 1024;
const B_20M = 2048;
const B_VIS5M = 4096;
const B_RET = 8192;
const B_ENTRY_M5 = 16384;
const B_SIGNED5M = 32768;
const B_CONVERTED = 65536;

const BIT_KEYS = [
  [B_VISIT, 'visit'],
  [B_ENTER, 'enter'],
  [B_READY, 'ready'],
  [B_PLAY, 'play'],
  [B_30S, 's30'],
  [B_1M, 'm1'],
  [B_2M, 'm2'],
  [B_3M, 'm3'],
  [B_4M, 'm4'],
  [B_5M, 'm5'],
  [B_SIGNED5M, 's5m'],
  [B_10M, 'm10'],
  [B_20M, 'm20'],
  [B_VIS5M, 'vis5m'],
  [B_RET, 'ret'],
];

const TIME_THRESHOLDS = [
  [30, B_30S],
  [60, B_1M],
  [120, B_2M],
  [180, B_3M],
  [240, B_4M],
  [300, B_5M],
  [600, B_10M],
  [1200, B_20M],
];

const CHURN_KEYS = ['launcher', 'loading', 'load_failed', 'title_cover', 'play_0_30s', 'play_30s_2m', 'play_2m_5m', 'after_death'];
const STAGES = ['launcher', 'loading', 'title_cover', 'play'];
const SIGNIN_PLACES = ['launch_lize', 'launch_king', 'launch_briar', 'launch_carmilla', 'launch_seven', 'launch_main', 'spell_lize', 'spell_king', 'spell_briar', 'spell_carmilla', 'spell_seven', 'pause', 'after_win', 'after_win_next', 'after_loss', 'nudge_tap', 'nudge_pause', 'menu'];
const VALID_BOSSES = ['mahoraga', 'lize', 'king', 'briar', 'carmilla', 'seven', 'rival'];
const VALID_MODES = ['boss', 'rival', 'dummy', 'duel'];
const VALID_MAPS = ['meadow', 'vale', 'shibuya'];
const VALID_DEVICES = ['keys', 'touch', 'pad'];
const VALID_GRADES = ['low', 'medium', 'high'];
const VALID_FPS = ['f60', 'f30', 'low30'];
const VALID_VIEWS = ['third', 'first'];
const VALID_LANGS = ['en', 'zh', 'es'];

function fnv1a32(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function emptyFunnel() {
  return { visit: 0, enter: 0, ready: 0, play: 0, s30: 0, m1: 0, m2: 0, m3: 0, m4: 0, m5: 0, s5m: 0, m10: 0, m20: 0, vis5m: 0, ret: 0 };
}

function emptyDay(day) {
  return {
    v: 1,
    day,
    funnel: { signed: emptyFunnel(), guest: emptyFunnel() },
    time: { signedActiveSec: 0, guestActiveSec: 0, signedVisibleSec: 0, guestVisibleSec: 0, sessions: 0 },
    churn: { launcher: 0, loading: 0, load_failed: 0, title_cover: 0, play_0_30s: 0, play_30s_2m: 0, play_2m_5m: 0, after_death: 0 },
    entry: {},
    modes: { boss: 0, rival: 0, dummy: 0, duel: 0 },
    maps: { meadow: 0, vale: 0, shibuya: 0 },
    bosses: {},
    spells: { casts: {}, selects: {}, bookOpens: 0, barEdits: 0 },
    signInClicks: 0,
    signInWhere: {},
    signInOk: {},
    signInFail: {},
    conversions: 0,
    convertedCounted: 0,
    quickStarts: 0,
    tech: {
      devices: { keys: 0, touch: 0, pad: 0 },
      grades: { low: 0, medium: 0, high: 0 },
      downgrades: 0,
      fps: { f60: 0, f30: 0, low30: 0 },
      loadMs: { under2s: 0, s2_5: 0, s5_10: 0, over10s: 0, failed: 0 },
      views: { third: 0, first: 0 },
      langs: { en: 0, zh: 0, es: 0 },
      runtimeErrors: 0,
      errorSessions: 0,
    },
  };
}

function cleanEntryKey(raw) {
  const s = typeof raw === 'string' ? raw.slice(0, 40) : '';
  return /^[a-z0-9_:-]{1,40}$/.test(s) ? s : '';
}

function cleanBossKey(raw) {
  return VALID_BOSSES.includes(raw) ? raw : '';
}

function cleanSpellKey(raw) {
  const s = typeof raw === 'string' ? raw.slice(0, 24) : '';
  return /^[a-z0-9_]{1,24}$/.test(s) ? s : '';
}

function loadBucket(ms) {
  if (ms < 2000) return 'under2s';
  if (ms < 5000) return 's2_5';
  if (ms < 10000) return 's5_10';
  return 'over10s';
}

function churnReasonOf(st, activeSec) {
  if (st.loadFailed) return 'load_failed';
  if (st.stage === 'launcher') return 'launcher';
  if (st.stage === 'loading') return 'loading';
  if (st.stage === 'title_cover') return 'title_cover';
  if (st.hadDeath && activeSec < 300) return 'after_death';
  if (activeSec < 30) return 'play_0_30s';
  if (activeSec < 120) return 'play_30s_2m';
  return 'play_2m_5m';
}

function ensureState(room, player) {
  if (!room.memory.tel) room.memory.tel = {};
  let st = room.memory.tel[player.id];
  if (!st) {
    const now = room.now();
    st = {
      joinedAt: now,
      lastAt: now,
      creditedActive: 0,
      creditedVisible: 0,
      pendingActive: 0,
      pendingVisible: 0,
      stage: 'launcher',
      entryKey: '',
      returning: false,
      signedIn: Boolean(player?.handle),
      authChecked: Boolean(player?.handle),
      authAt: 0,
      authTries: 0,
      converted: false,
      conversionPending: false,
      hadDeath: false,
      loadFailed: false,
      stageMask: B_VISIT,
      events: [],
      flushedOnce: false,
      flushing: false,
      pendingBye: false,
      lastFlushAt: now,
      churnRecorded: false,
    };
    room.memory.tel[player.id] = st;
  }
  return st;
}

async function flushPlayer(room, player, isLeave) {
  const st = room.memory?.tel?.[player.id];
  if (!st) return;
  if (st.flushing) {
    if (isLeave) st.pendingBye = true;
    return;
  }
  const dActive = Math.max(0, Math.round(st.pendingActive));
  const dVisible = Math.max(0, Math.round(st.pendingVisible));
  const evs = st.events.splice(0, 40);
  const needLeaveCheck = Boolean(isLeave && !st.churnRecorded);
  if (st.flushedOnce && dActive === 0 && dVisible === 0 && evs.length === 0 && !needLeaveCheck && st.stageMask <= B_VISIT) {
    return;
  }
  st.flushing = true;
  st.pendingActive = 0;
  st.pendingVisible = 0;
  const now = room.now();
  st.lastFlushAt = now;

  try {
    const day = new Date(now).toISOString().slice(0, 10);
    const signedIn = Boolean(st.signedIn);
    const pid = fnv1a32(String(player?.id ?? 'guest')).toString(36);
    const shard = fnv1a32(pid) & 3;
    const pKey = `tel:p:${day}:${shard}`;

    let addedMask = 0;
    let totalActive = 0;
    let entryConverted = false;
    let entryForDay = st.entryKey;
    let wasConverted = false;

    await room.shared.update(pKey, (cur) => {
      const map = cur && typeof cur === 'object' ? cur : {};
      const prev = Array.isArray(map[pid]) ? map[pid] : [0, 0, 0, '', 0];
      const prevActive = Math.max(0, Number(prev[0]) || 0);
      const prevVisible = Math.max(0, Number(prev[1]) || 0);
      const prevMask = Number(prev[2]) || 0;
      const prevEntry = typeof prev[3] === 'string' ? prev[3] : '';
      const prevSigned = Math.max(0, Number(prev[4]) || 0);
      const nextActive = Math.min(86400, prevActive + dActive);
      const nextSigned = Math.min(86400, prevSigned + (signedIn ? dActive : 0));
      const nextVisible = Math.min(86400, Math.max(nextActive, prevVisible + dVisible));
      let nextMask = prevMask | st.stageMask;
      if (st.returning) nextMask |= B_RET;
      for (const [sec, bit] of TIME_THRESHOLDS) {
        if (nextActive >= sec) nextMask |= bit;
      }
      if (nextVisible >= 300) nextMask |= B_VIS5M;
      if (nextSigned >= 300) nextMask |= B_SIGNED5M;
      if (st.converted) nextMask |= B_CONVERTED;
      wasConverted = Boolean(nextMask & B_CONVERTED);
      const chosenEntry = prevEntry || st.entryKey;
      entryForDay = chosenEntry;
      if ((nextMask & B_5M) && !(prevMask & B_ENTRY_M5) && chosenEntry) {
        nextMask |= B_ENTRY_M5;
        entryConverted = true;
      }
      addedMask = nextMask & ~prevMask;
      totalActive = nextActive;
      map[pid] = [nextActive, nextVisible, nextMask, chosenEntry, nextSigned];
      return map;
    });

    const isFirstSessionFlush = !st.flushedOnce;
    st.flushedOnce = true;
    st.conversionPending = false;

    let churnKey = '';
    if (isLeave && !st.churnRecorded && totalActive < 300) {
      churnKey = churnReasonOf(st, totalActive);
      st.churnRecorded = true;
    }

    await room.shared.update(`tel:d:${day}`, (cur) => {
      const doc = cur && typeof cur === 'object' && cur.v === 1 ? cur : emptyDay(day);
      const bucket = signedIn ? 'signed' : 'guest';
      const f = doc.funnel[bucket] || (doc.funnel[bucket] = emptyFunnel());
      for (const [bit, name] of BIT_KEYS) {
        if (addedMask & bit) f[name] = (f[name] || 0) + 1;
      }

      if (signedIn) {
        doc.time.signedActiveSec += dActive;
        doc.time.signedVisibleSec += dVisible;
      } else {
        doc.time.guestActiveSec += dActive;
        doc.time.guestVisibleSec += dVisible;
      }
      if (isFirstSessionFlush) doc.time.sessions += 1;

      if (!doc.signInOk || typeof doc.signInOk !== 'object') doc.signInOk = {};
      if (!doc.signInFail || typeof doc.signInFail !== 'object') doc.signInFail = {};
      doc.conversions = Number(doc.conversions) || 0;
      doc.convertedCounted = Number(doc.convertedCounted) || 0;
      doc.tech.runtimeErrors = Number(doc.tech.runtimeErrors) || 0;
      doc.tech.errorSessions = Number(doc.tech.errorSessions) || 0;
      if (addedMask & B_CONVERTED) doc.conversions += 1;
      if ((addedMask & B_SIGNED5M) && wasConverted) doc.convertedCounted += 1;

      if (churnKey && CHURN_KEYS.includes(churnKey)) {
        doc.churn[churnKey] = (doc.churn[churnKey] || 0) + 1;
      }

      if (entryConverted && entryForDay) {
        const e = doc.entry[entryForDay] || (doc.entry[entryForDay] = { starts: 0, signedStarts: 0, m5: 0, signedM5: 0 });
        e.m5 += 1;
        if (signedIn) e.signedM5 += 1;
      }

      for (const ev of evs) {
        if (!ev || typeof ev !== 'object') continue;
        const t = ev.t;
        if (t === 'enter') {
          const ek = cleanEntryKey(ev.entry);
          if (ek) {
            const e = doc.entry[ek] || (doc.entry[ek] = { starts: 0, signedStarts: 0, m5: 0, signedM5: 0 });
            e.starts += 1;
            if (signedIn) e.signedStarts += 1;
          }
          if (VALID_MODES.includes(ev.mode)) doc.modes[ev.mode] = (doc.modes[ev.mode] || 0) + 1;
          if (ev.quick === true) doc.quickStarts = (Number(doc.quickStarts) || 0) + 1;
          if (VALID_MAPS.includes(ev.map)) doc.maps[ev.map] = (doc.maps[ev.map] || 0) + 1;
          if (VALID_DEVICES.includes(ev.device)) doc.tech.devices[ev.device] = (doc.tech.devices[ev.device] || 0) + 1;
          if (VALID_LANGS.includes(ev.lang)) doc.tech.langs[ev.lang] = (doc.tech.langs[ev.lang] || 0) + 1;
        } else if (t === 'ready') {
          const ms = Math.max(0, Number(ev.ms) || 0);
          const lb = loadBucket(ms);
          doc.tech.loadMs[lb] = (doc.tech.loadMs[lb] || 0) + 1;
          if (VALID_GRADES.includes(ev.grade)) doc.tech.grades[ev.grade] = (doc.tech.grades[ev.grade] || 0) + 1;
        } else if (t === 'loadFailed') {
          doc.tech.loadMs.failed = (doc.tech.loadMs.failed || 0) + 1;
        } else if (t === 'downgrade') {
          doc.tech.downgrades = (doc.tech.downgrades || 0) + 1;
          if (VALID_GRADES.includes(ev.grade)) doc.tech.grades[ev.grade] = (doc.tech.grades[ev.grade] || 0) + 1;
        } else if (t === 'fps') {
          if (VALID_FPS.includes(ev.bucket)) doc.tech.fps[ev.bucket] = (doc.tech.fps[ev.bucket] || 0) + 1;
        } else if (t === 'view') {
          if (VALID_VIEWS.includes(ev.view)) doc.tech.views[ev.view] = (doc.tech.views[ev.view] || 0) + 1;
        } else if (t === 'device') {
          if (VALID_DEVICES.includes(ev.device)) doc.tech.devices[ev.device] = (doc.tech.devices[ev.device] || 0) + 1;
        } else if (t === 'fightStart') {
          const bk = cleanBossKey(ev.boss);
          if (bk) {
            const b = doc.bosses[bk] || (doc.bosses[bk] = { starts: 0, p2: 0, wins: 0, deaths: 0, rematches: 0, quits: 0, allyStarts: 0, allyWins: 0, fightSec: 0, hpDealtPctSum: 0 });
            b.starts += 1;
            if (ev.ally) b.allyStarts += 1;
          }
        } else if (t === 'fightP2') {
          const bk = cleanBossKey(ev.boss);
          if (bk && doc.bosses[bk]) doc.bosses[bk].p2 += 1;
        } else if (t === 'fightEnd') {
          const bk = cleanBossKey(ev.boss);
          if (bk) {
            const b = doc.bosses[bk] || (doc.bosses[bk] = { starts: 0, p2: 0, wins: 0, deaths: 0, rematches: 0, quits: 0, allyStarts: 0, allyWins: 0, fightSec: 0, hpDealtPctSum: 0 });
            if (ev.outcome === 'win') {
              b.wins += 1;
              if (ev.ally) b.allyWins += 1;
            } else if (ev.outcome === 'death') {
              b.deaths += 1;
            } else if (ev.outcome === 'quit') {
              b.quits += 1;
            }
            const ft = Math.max(0, Math.min(3600, Math.round(Number(ev.time) || 0)));
            const hpPct = Math.max(0, Math.min(100, Math.round(Number(ev.hpPct) || 0)));
            b.fightSec += ft;
            b.hpDealtPctSum += hpPct;
          }
        } else if (t === 'rematch') {
          const bk = cleanBossKey(ev.boss);
          if (bk && doc.bosses[bk]) doc.bosses[bk].rematches += 1;
        } else if (t === 'quit') {
          const bk = cleanBossKey(ev.boss);
          if (bk && doc.bosses[bk]) doc.bosses[bk].quits += 1;
        } else if (t === 'spells') {
          if (ev.casts && typeof ev.casts === 'object') {
            for (const [k, v] of Object.entries(ev.casts)) {
              const sk = cleanSpellKey(k);
              const n = Math.max(0, Math.min(500, Math.round(Number(v) || 0)));
              if (sk && n > 0) doc.spells.casts[sk] = (doc.spells.casts[sk] || 0) + n;
            }
          }
          if (ev.selects && typeof ev.selects === 'object') {
            for (const [k, v] of Object.entries(ev.selects)) {
              const sk = cleanSpellKey(k);
              const n = Math.max(0, Math.min(500, Math.round(Number(v) || 0)));
              if (sk && n > 0) doc.spells.selects[sk] = (doc.spells.selects[sk] || 0) + n;
            }
          }
          if (ev.book) doc.spells.bookOpens += Math.max(0, Math.min(100, Math.round(Number(ev.book) || 0)));
          if (ev.bar) doc.spells.barEdits += Math.max(0, Math.min(100, Math.round(Number(ev.bar) || 0)));
        } else if (t === 'signInClick') {
          doc.signInClicks = (doc.signInClicks || 0) + 1;
          const wk = SIGNIN_PLACES.includes(ev.where) ? ev.where : 'menu';
          if (!doc.signInWhere || typeof doc.signInWhere !== 'object') doc.signInWhere = {};
          doc.signInWhere[wk] = (doc.signInWhere[wk] || 0) + 1;
        } else if (t === 'signInResult') {
          const wk = SIGNIN_PLACES.includes(ev.where) ? ev.where : 'menu';
          const bag = ev.ok === true ? doc.signInOk : doc.signInFail;
          bag[wk] = (bag[wk] || 0) + 1;
        } else if (t === 'runtimeError') {
          doc.tech.runtimeErrors += 1;
          if (ev.first === true) doc.tech.errorSessions += 1;
        }
      }
      return doc;
    });

    await room.shared.update('tel:meta', (cur) => {
      const m = cur && typeof cur === 'object' && cur.v === 1
        ? cur
        : { v: 1, since: day, updatedAt: now, days: [], countedPlays: 0, visibleCountedPlays: 0, guest5m: 0, guestVis5m: 0, uniqueSignedDays: 0, uniqueGuestDays: 0, sessions: 0, totalActiveSec: 0, signInClicks: 0, signInOk: 0, signInFail: 0, conversions: 0, convertedCounted: 0 };
      if (!m.days.includes(day)) {
        m.days.push(day);
        m.days.sort();
        if (m.days.length > 120) m.days = m.days.slice(-120);
      }
      m.updatedAt = now;
      if (isFirstSessionFlush) m.sessions += 1;
      m.totalActiveSec += dActive;
      if (addedMask & B_VISIT) {
        if (signedIn) m.uniqueSignedDays += 1;
        else m.uniqueGuestDays += 1;
      }
      if (addedMask & B_SIGNED5M) m.countedPlays += 1;
      if ((addedMask & B_5M) && !signedIn) m.guest5m += 1;
      if (addedMask & B_CONVERTED) m.conversions = (Number(m.conversions) || 0) + 1;
      if ((addedMask & B_SIGNED5M) && wasConverted) m.convertedCounted = (Number(m.convertedCounted) || 0) + 1;
      if (addedMask & B_VIS5M) {
        if (signedIn) m.visibleCountedPlays += 1;
        else m.guestVis5m += 1;
      }
      for (const ev of evs) {
        if (ev?.t === 'signInClick') m.signInClicks = (m.signInClicks || 0) + 1;
        if (ev?.t === 'signInResult') {
          if (ev.ok === true) m.signInOk = (Number(m.signInOk) || 0) + 1;
          else m.signInFail = (Number(m.signInFail) || 0) + 1;
        }
      }
      return m;
    });
  } catch (e) {
    console.log('tel flush error', e?.message ?? String(e));
  } finally {
    st.flushing = false;
  }
  if (st.pendingBye && !st.churnRecorded && room.memory?.tel?.[player.id] === st) {
    st.pendingBye = false;
    await flushPlayer(room, player, true);
  }
}

export default {
  join(room, player) {
    ensureState(room, player);
  },

  async leave(room, player) {
    const st = room.memory?.tel?.[player.id];
    if (!st) return;
    const now = room.now();
    const gapSec = Math.round((now - st.lastAt) / 1000);
    if (st.stage === 'play' && gapSec >= 1 && gapSec <= 50) {
      const tail = Math.min(45, gapSec);
      st.pendingActive += tail;
      st.pendingVisible += tail;
    }
    await flushPlayer(room, player, true);
    delete room.memory.tel[player.id];
  },

  async message(room, player, msg) {
    if (!msg || typeof msg !== 'object' || msg.__tel !== 1) {
      for (const p of room.players) {
        if (p.id !== player.id) room.send(msg, { to: p.id });
      }
      return;
    }

    const st = ensureState(room, player);
    if (!st.authChecked) {
      if (player?.handle || room.players?.find((p) => p.id === player.id)?.handle) {
        st.signedIn = true;
        st.authChecked = true;
      } else if (msg.si === true) {
        st.authChecked = true;
        try {
          await player.saves.update('progress', (p) => p ?? { v: 1 });
          st.signedIn = true;
        } catch {
          st.signedIn = false;
        }
      } else {
        st.authChecked = true;
        st.signedIn = false;
      }
    }
    const now = room.now();
    const maxWallSec = Math.max(0, Math.ceil((now - st.joinedAt) / 1000) + 10);

    const reqVis = Math.max(0, Math.min(120, Math.round(Number(msg.dv) || 0)));
    const reqAct = Math.max(0, Math.min(120, Math.min(reqVis || 120, Math.round(Number(msg.da) || 0))));

    const roomVisLeft = Math.max(0, maxWallSec - st.creditedVisible);
    const roomActLeft = Math.max(0, maxWallSec - st.creditedActive);
    const addVis = Math.min(reqVis, roomVisLeft);
    const addAct = Math.min(reqAct, roomActLeft);

    st.creditedVisible += addVis;
    st.creditedActive += addAct;
    st.pendingVisible += addVis;
    st.pendingActive += addAct;
    st.lastAt = now;

    if (!st.signedIn && msg.si === true && st.authTries < 4 && now - st.authAt >= 15000) {
      st.authTries += 1;
      st.authAt = now;
      if (st.pendingActive > 0 || st.pendingVisible > 0) {
        await flushPlayer(room, player, false);
      }
      try {
        await player.saves.update('progress', (p) => p ?? { v: 1 });
        st.signedIn = true;
        st.converted = true;
        st.conversionPending = true;
      } catch {
        st.signedIn = false;
      }
    }

    if (STAGES.includes(msg.stage)) {
      st.stage = msg.stage;
      if (msg.stage === 'play') st.stageMask |= B_ENTER | B_READY | B_PLAY;
      else if (msg.stage === 'loading' || msg.stage === 'title_cover') st.stageMask |= B_ENTER;
    }
    const ek = cleanEntryKey(msg.entry);
    if (ek && !st.entryKey) st.entryKey = ek;
    if (msg.returning) st.returning = true;

    let urgent = !st.flushedOnce || Boolean(msg.final) || Boolean(msg.u);
    if (st.creditedActive >= 300 && st.creditedActive - st.pendingActive < 300) urgent = true;
    if (st.pendingActive >= 45 || now - st.lastFlushAt >= 45000) urgent = true;

    if (Array.isArray(msg.ev)) {
      for (const ev of msg.ev.slice(0, 20)) {
        if (!ev || typeof ev !== 'object') continue;
        if (ev.t === 'ready') st.stageMask |= B_READY;
        if (ev.t === 'enter') st.stageMask |= B_ENTER;
        if (ev.t === 'loadFailed') {
          st.loadFailed = true;
          urgent = true;
        }
        if (ev.t === 'fightEnd') {
          if (ev.outcome === 'death') st.hadDeath = true;
          urgent = true;
        }
        if (st.events.length < 40) st.events.push(ev);
      }
    }

    if (st.conversionPending) urgent = true;
    if (msg.cv === true && st.signedIn) st.converted = true;
    if (msg.bye === true) {
      await flushPlayer(room, player, true);
      return;
    }
    if (urgent) await flushPlayer(room, player, false);
  },
};
