import { telemetry } from './telemetry.js';

const DISABLED_FLAGS = ['capture', 'patch-test', 'nopad', 'shot', 'nosound', 'nomusic', 'asleep'];
const FREE_BOSSES = new Set(['mahoraga']);
const LOCKED_BOSSES = new Set(['lize', 'king', 'briar', 'carmilla']);
const UNLOCK_KEY = 'grimoire.unlock';
const PENDING_KEY = 'grimoire.signin';
const POST_KEY = 'grimoire.post';
const STREAK_KEY = 'grimoire.streak';
const SAVE_KEY = 'progress';
const DAY_BOSSES = ['mahoraga', 'lize', 'king', 'briar', 'carmilla'];

const utcDay = (offset = 0) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

function cleanStreak(v) {
  const last = typeof v?.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.last) ? v.last : '';
  const n = Math.max(0, Math.min(10000, Math.round(Number(v?.n) || 0)));
  const best = Math.max(n, Math.min(10000, Math.round(Number(v?.best) || 0)));
  return last && n ? { last, n, best } : null;
}

function laterStreak(a, b) {
  const x = cleanStreak(a), y = cleanStreak(b);
  if (!x) return y;
  if (!y) return x;
  if (x.last !== y.last) return x.last > y.last ? { ...x, best: Math.max(x.best, y.best) } : { ...y, best: Math.max(x.best, y.best) };
  return { last: x.last, n: Math.max(x.n, y.n), best: Math.max(x.best, y.best) };
}

export function dayBoss(day = utcDay()) {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
  return DAY_BOSSES[((n % DAY_BOSSES.length) + DAY_BOSSES.length) % DAY_BOSSES.length];
}

function readJson(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return v && typeof v === 'object' ? v : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function readLocalProgress() {
  let bar = null;
  try {
    const b = JSON.parse(localStorage.getItem('grimoire.bar') ?? 'null');
    if (Array.isArray(b)) bar = b;
  } catch {}
  return {
    mahoraga: readJson('small-magic.mahoraga', {}),
    bests: readJson('grimoire.bests', {}),
    bar,
    streak: cleanStreak(readJson(STREAK_KEY, null)),
  };
}

function mergeBests(a, b) {
  const out = {};
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) {
    const av = Number(a?.[k]) || 0;
    const bv = Number(b?.[k]) || 0;
    const m = Math.max(av, bv);
    if (Number.isSafeInteger(m) && m >= 1e12) out[k] = m;
  }
  return out;
}

function bestsDiffer(a, b) {
  const ak = Object.keys(a || {});
  const bk = Object.keys(b || {});
  if (ak.length !== bk.length) return true;
  for (const k of ak) {
    if (Number(a[k]) !== Number(b?.[k])) return true;
  }
  return false;
}

function createAccount() {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
  const disabled = DISABLED_FLAGS.some((f) => q.has(f));
  const patchNow = () => {
    if (disabled || typeof window === 'undefined') return null;
    const p = window.patch;
    return p && typeof p.getPlayer === 'function' && (typeof p.signIn === 'function' || Boolean(p.saves)) ? p : null;
  };

  let player = patchNow()?.player ?? null;
  let checked = Boolean(player);
  let syncedFor = '';
  let saveTimer = 0;
  let signInSeq = 0;
  const listeners = new Set();

  const notify = () => {
    for (const fn of listeners) {
      try { fn(api); } catch {}
    }
  };

  async function syncCloud() {
    const p = patchNow();
    const id = player?.id;
    if (!p?.saves || !id || syncedFor === id) return;
    syncedFor = id;
    try {
      const cloud = await p.saves.get(SAVE_KEY).catch(() => null);
      const loc = readLocalProgress();
      const tamed = Boolean(loc.mahoraga?.tamed || cloud?.mahoraga?.tamed);
      const mergedBests = mergeBests(loc.bests, cloud?.bests);
      const mergedBar = Array.isArray(loc.bar) && loc.bar.length ? loc.bar : (Array.isArray(cloud?.bar) && cloud.bar.length ? cloud.bar : null);
      const mergedStreak = laterStreak(loc.streak, cloud?.streak);
      if (mergedStreak && JSON.stringify(mergedStreak) !== JSON.stringify(loc.streak)) writeJson(STREAK_KEY, mergedStreak);

      if (tamed && !loc.mahoraga?.tamed) {
        writeJson('small-magic.mahoraga', { tamed: true, ritual: false });
      }
      if (bestsDiffer(mergedBests, loc.bests)) {
        writeJson('grimoire.bests', mergedBests);
      }
      if (!Array.isArray(loc.bar) && Array.isArray(mergedBar)) {
        writeJson('grimoire.bar', mergedBar);
      }

      const needPush = (tamed && !cloud?.mahoraga?.tamed)
        || bestsDiffer(mergedBests, cloud?.bests || {})
        || (!Array.isArray(cloud?.bar) && Array.isArray(mergedBar))
        || JSON.stringify(cleanStreak(cloud?.streak)) !== JSON.stringify(mergedStreak);
      if (needPush) {
        const nextDoc = {
          v: 1,
          mahoraga: tamed ? { tamed: true, ritual: false } : {},
          bests: mergedBests,
          bar: mergedBar,
          updatedAt: Date.now(),
        };
        await p.saves.update(SAVE_KEY, (prev) => ({
          v: 1,
          mahoraga: (tamed || prev?.mahoraga?.tamed) ? { tamed: true, ritual: false } : (prev?.mahoraga ?? {}),
          bests: mergeBests(mergedBests, prev?.bests),
          bar: mergedBar ?? prev?.bar ?? null,
          streak: laterStreak(mergedStreak, prev?.streak),
          updatedAt: Date.now(),
        })).catch(() => null);
        if (!cloud) writeJson('small-magic.mahoraga', nextDoc.mahoraga);
      }
    } catch {}
  }

  let initPromise = null;
  const init = () => {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      const p = patchNow();
      if (!p) {
        checked = true;
        return;
      }
      try {
        player = (await p.getPlayer()) ?? null;
      } catch {
        player = null;
      }
      checked = true;
      if (player?.id) await syncCloud();
      settlePending();
      notify();
    })();
    return initPromise;
  };

  function settlePending() {
    const pend = readJson(PENDING_KEY, null);
    if (!pend) return;
    try { localStorage.removeItem(PENDING_KEY); } catch {}
    if (Date.now() - (Number(pend.at) || 0) > 600000) return;
    telemetry.signInResult(String(pend.where || 'menu'), Boolean(player?.id));
  }

  function markPlayed() {
    if (!player?.id) return;
    const today = utcDay();
    const cur = cleanStreak(readJson(STREAK_KEY, null));
    if (cur?.last === today) return;
    const n = cur?.last === utcDay(-1) ? cur.n + 1 : 1;
    writeJson(STREAK_KEY, { last: today, n, best: Math.max(n, cur?.best || 0) });
    api.saveProgress();
    notify();
  }
  telemetry.onMilestone((key) => { if (key === 's5m') markPlayed(); });

  if (patchNow()) {
    init();
    patchNow()?.addEventListener?.('playerchange', async () => {
      const p = patchNow();
      if (!p) return;
      try {
        player = p.player ?? (await p.getPlayer()) ?? null;
      } catch {
        player = null;
      }
      checked = true;
      if (player?.id) {
        await syncCloud();
        settlePending();
      }
      notify();
    });
  } else {
    checked = true;
  }

  const api = {
    get on() { return Boolean(patchNow()); },
    get signedIn() { return Boolean(player?.id); },
    get isGuest() { return Boolean(patchNow()) && checked && !player?.id; },
    get player() { return player; },
    dayBoss,
    get streak() {
      const cur = cleanStreak(readJson(STREAK_KEY, null));
      if (!cur || (cur.last !== utcDay() && cur.last !== utcDay(-1))) return 0;
      return cur.n;
    },
    get playedToday() {
      return cleanStreak(readJson(STREAK_KEY, null))?.last === utcDay();
    },
    bossLocked(key) {
      return Boolean(key) && LOCKED_BOSSES.has(key) && api.isGuest && !FREE_BOSSES.has(key);
    },
    ready() {
      return patchNow() ? init() : Promise.resolve();
    },
    onChange(fn) {
      if (typeof fn === 'function') listeners.add(fn);
      return () => listeners.delete(fn);
    },
    pushCloudSave() {
      const p = patchNow();
      if (!p?.saves || !player?.id) return Promise.resolve(null);
      const loc = readLocalProgress();
      const tamed = Boolean(loc.mahoraga?.tamed);
      return p.saves.update(SAVE_KEY, (prev) => ({
        v: 1,
        mahoraga: (tamed || prev?.mahoraga?.tamed) ? { tamed: true, ritual: false } : (prev?.mahoraga ?? {}),
        bests: mergeBests(loc.bests, prev?.bests),
        bar: Array.isArray(loc.bar) && loc.bar.length ? loc.bar : (prev?.bar ?? null),
        streak: laterStreak(loc.streak, prev?.streak),
        updatedAt: Date.now(),
      })).catch(() => null);
    },
    saveProgress() {
      const p = patchNow();
      if (!p?.saves || !player?.id) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => { api.pushCloudSave(); }, 1500);
    },
    async saveProgressNow(timeoutMs = 1500) {
      clearTimeout(saveTimer);
      saveTimer = 0;
      await Promise.race([
        api.pushCloudSave(),
        new Promise((r) => setTimeout(r, timeoutMs)),
      ]);
    },
    async signIn(intent = null, where = 'menu') {
      telemetry.signInClick(where);
      const p = patchNow();
      if (!p) return false;
      const prevPend = readJson(PENDING_KEY, null);
      if (prevPend?.seq && prevPend.seq <= signInSeq) {
        try { localStorage.removeItem(PENDING_KEY); } catch {}
        telemetry.signInResult(String(prevPend.where || 'menu'), false);
      }
      const seq = ++signInSeq;
      writeJson(PENDING_KEY, { where, at: Date.now(), seq });
      if (intent?.post) {
        writeJson(POST_KEY, { boss: String(intent.post), at: Date.now() });
      }
      if (intent && typeof intent === 'object' && intent.mode) {
        writeJson(UNLOCK_KEY, {
          mode: intent.mode || 'boss',
          boss: intent.boss || '',
          map: intent.map || '',
          at: Date.now(),
        });
      } else if (!intent) {
        try { localStorage.removeItem(UNLOCK_KEY); } catch {}
      }
      let nextPlayer = null;
      try {
        nextPlayer = typeof p.signIn === 'function'
          ? await p.signIn()
          : await p.getPlayer({ signIn: true });
      } catch {
        try { localStorage.removeItem(UNLOCK_KEY); } catch {}
        try { localStorage.removeItem(POST_KEY); } catch {}
        nextPlayer = null;
      }
      if (nextPlayer?.id) {
        try { localStorage.removeItem(PENDING_KEY); } catch {}
        telemetry.signInResult(where, true);
        player = nextPlayer;
        checked = true;
        await syncCloud();
        notify();
        return true;
      }
      setTimeout(() => {
        const pend = readJson(PENDING_KEY, null);
        if (!pend || pend.seq !== seq) return;
        try { localStorage.removeItem(PENDING_KEY); } catch {}
        telemetry.signInResult(where, Boolean(player?.id));
      }, 2500);
      notify();
      return false;
    },
    consumePost() {
      if (!api.signedIn) return '';
      const saved = readJson(POST_KEY, null);
      try { localStorage.removeItem(POST_KEY); } catch {}
      if (!saved || Date.now() - (Number(saved.at) || 0) > 600000) return '';
      return String(saved.boss || '');
    },
    consumeUnlock() {
      if (!api.signedIn) return null;
      const saved = readJson(UNLOCK_KEY, null);
      try { localStorage.removeItem(UNLOCK_KEY); } catch {}
      if (!saved || Date.now() - (Number(saved.at) || 0) > 600000) return null;
      return {
        mode: String(saved.mode || ''),
        boss: String(saved.boss || ''),
        map: String(saved.map || ''),
      };
    },
  };

  return api;
}

export const account = globalThis.__grimoireAccount ?? (globalThis.__grimoireAccount = createAccount());
