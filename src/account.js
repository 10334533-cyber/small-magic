import { telemetry } from './telemetry.js';

const DISABLED_FLAGS = ['capture', 'patch-test', 'nopad', 'shot', 'nosound', 'nomusic', 'asleep'];
const FREE_BOSSES = new Set(['mahoraga']);
const LOCKED_BOSSES = new Set(['lize', 'king', 'briar', 'carmilla']);
const UNLOCK_KEY = 'grimoire.unlock';
const SAVE_KEY = 'progress';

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
        || (!Array.isArray(cloud?.bar) && Array.isArray(mergedBar));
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
      notify();
    })();
    return initPromise;
  };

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
      if (player?.id) await syncCloud();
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
    saveProgress() {
      const p = patchNow();
      if (!p?.saves || !player?.id) return;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        const loc = readLocalProgress();
        const tamed = Boolean(loc.mahoraga?.tamed);
        p.saves.update(SAVE_KEY, (prev) => ({
          v: 1,
          mahoraga: (tamed || prev?.mahoraga?.tamed) ? { tamed: true, ritual: false } : (prev?.mahoraga ?? {}),
          bests: mergeBests(loc.bests, prev?.bests),
          bar: Array.isArray(loc.bar) && loc.bar.length ? loc.bar : (prev?.bar ?? null),
          updatedAt: Date.now(),
        })).catch(() => {});
      }, 1500);
    },
    async signIn(intent = null, where = 'menu') {
      telemetry.signInClick(where);
      const p = patchNow();
      if (!p) return false;
      if (intent && typeof intent === 'object') {
        writeJson(UNLOCK_KEY, {
          mode: intent.mode || 'boss',
          boss: intent.boss || '',
          map: intent.map || '',
          at: Date.now(),
        });
      } else {
        try { localStorage.removeItem(UNLOCK_KEY); } catch {}
      }
      let nextPlayer = null;
      try {
        nextPlayer = typeof p.signIn === 'function'
          ? await p.signIn()
          : await p.getPlayer({ signIn: true });
      } catch {
        try { localStorage.removeItem(UNLOCK_KEY); } catch {}
        nextPlayer = null;
      }
      if (nextPlayer?.id) {
        player = nextPlayer;
        checked = true;
        await syncCloud();
        notify();
        return true;
      }
      notify();
      return false;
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
