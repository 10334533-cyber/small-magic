import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { unpack } from '../src/boards.js';

const args = process.argv.slice(2);
const val = (n, d) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : d;
};
const project = val('project', 'pmar/small-magic');
const sandbox = args.includes('--sandbox');
const daysLimit = Math.max(1, Number(val('days', '30')) || 30);
const outDir = resolve(val('out', 'shots/telemetry'));
const jsonOut = val('json', '');

const BOSS_LIST = [
  ['boss-mahoraga', 'mahoraga', 'Mahoraga'],
  ['boss-lize', 'lize', 'Sister Lize'],
  ['boss-king', 'king', 'Gilgamesh'],
  ['boss-briar', 'briar', 'Brother Ansel'],
  ['boss-carmilla', 'carmilla', 'Carmilla'],
  ['boss-rival', 'rival', 'The Rival'],
];

const FUNNEL_STEPS = [
  ['visit', 'Visit'],
  ['enter', 'Choose/Load'],
  ['ready', 'World Ready'],
  ['play', 'Play Started'],
  ['s30', '30s+'],
  ['m1', '1m+'],
  ['m2', '2m+'],
  ['m3', '3m+'],
  ['m4', '4m+'],
  ['m5', '5m+ Active'],
  ['s5m', '5m+ Signed (Counted)'],
  ['m10', '10m+'],
  ['m20', '20m+'],
];

const SIGNIN_LABELS = {
  launch_king: 'Boss Lock: Gilgamesh',
  launch_lize: 'Boss Lock: Sister Lize',
  launch_briar: 'Boss Lock: Brother Ansel',
  launch_carmilla: 'Boss Lock: Carmilla',
  launch_seven: 'Boss Lock: The Uncarved',
  launch_mahoraga: 'Boss Lock: Mahoraga',
  launch_main: 'Launcher Sign-In Banner',
  spell_lize: 'Spell Lock: Sister Lize',
  spell_king: 'Spell Lock: Gilgamesh',
  spell_briar: 'Spell Lock: Brother Ansel',
  spell_carmilla: 'Spell Lock: Carmilla',
  spell_seven: 'Spell Lock: The Uncarved',
  after_win: 'Post-Victory Prompt',
  after_win_next: 'Post-Victory: Next Boss',
  after_loss: 'Post-Defeat Prompt',
  nudge_tap: 'In-Game Nudge (tap)',
  nudge_pause: 'In-Game Nudge (pause menu)',
  pause: 'Pause Menu',
  menu: 'Menu / Other',
};

function runPch(pchArgs) {
  const txt = execFileSync('pch', [...pchArgs, '--json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  return JSON.parse(txt);
}

function tryPch(pchArgs, fallback = null) {
  try {
    return runPch(pchArgs);
  } catch {
    return fallback;
  }
}

function impliedUsdFor(count) {
  if (count <= 0) return 0;
  if (count < 500) return count * 0.2;
  if (count < 5000) return 100 + (count - 500) * (500 / 4500);
  return 600 + (count - 5000) * 0.02;
}

function fundProgress(n, ctx = {}) {
  const tier1 = n >= 500 ? 100 : 0;
  const tier2 = n >= 5000 ? 500 : 0;
  const extraSteps = n >= 5000 ? Math.floor((n - 5000) / 1000) : 0;
  const earnedUsd = tier1 + tier2 + extraSteps * 20;
  const continuousUsd = n < 5000 ? earnedUsd : +(600 + (n - 5000) * 0.02).toFixed(2);
  let nextTierAt = 500;
  let nextRewardUsd = 100;
  let stepPct = (n / 500) * 100;
  if (n >= 500 && n < 5000) {
    nextTierAt = 5000;
    nextRewardUsd = 500;
    stepPct = ((n - 500) / 4500) * 100;
  } else if (n >= 5000) {
    nextTierAt = (Math.floor(n / 1000) + 1) * 1000;
    nextRewardUsd = 20;
    stepPct = (((n - 5000) % 1000) / 1000) * 100;
  }
  const impliedAccruedUsd = +impliedUsdFor(n).toFixed(2);
  const earnedUsd80 = +(earnedUsd * 0.8).toFixed(2);
  const impliedAccruedUsd80 = +(impliedAccruedUsd * 0.8).toFixed(2);
  const dayDocs = Array.isArray(ctx.dayDocs) ? ctx.dayDocs : [];
  const trackedDays = Math.max(1, dayDocs.length);
  const todayUtc = String(ctx.generatedAt || new Date().toISOString()).slice(0, 10);
  const partialDay = dayDocs.length === 1 && dayDocs[0]?.day === todayUtc;
  const dailyPace = +(n / trackedDays).toFixed(1);
  const monthlyProjectedPlays = Math.round(dailyPace * 30);
  const daysToStep1 = n >= 500 ? 0 : (dailyPace > 0 ? Math.ceil((500 - n) / dailyPace) : null);
  const daysToStep2 = n >= 5000 ? 0 : (dailyPace > 0 ? Math.ceil((5000 - n) / dailyPace) : null);
  const projected30dImpliedUsd = +Math.max(0, impliedUsdFor(n + monthlyProjectedPlays) - impliedAccruedUsd).toFixed(2);
  const post5kMonthlyUsdAtPace = +(dailyPace * 30 * 0.02).toFixed(2);
  const guest5m = Math.max(0, Number(ctx.guest5m) || 0);
  const total5m = n + guest5m;
  const unpaidSharePct = total5m > 0 ? Math.round((guest5m / total5m) * 100) : 0;
  const guestScenarios = [25, 50, 100].map((pct) => {
    const extraPlays = Math.round(guest5m * (pct / 100));
    const newDailyPace = +((n + extraPlays) / trackedDays).toFixed(1);
    return {
      pct,
      extraPlays,
      newDailyPace,
      newDaysToStep1: n >= 500 ? 0 : (newDailyPace > 0 ? Math.ceil((500 - n) / newDailyPace) : null),
      newDaysToStep2: n >= 5000 ? 0 : (newDailyPace > 0 ? Math.ceil((5000 - n) / newDailyPace) : null),
      extraImpliedUsd: +Math.max(0, impliedUsdFor(n + extraPlays) - impliedAccruedUsd).toFixed(2),
    };
  });
  const trackedSessions = Math.max(0, Number(ctx.sessions) || 0);
  const countedPer100Sessions = trackedSessions > 0 ? +((n / trackedSessions) * 100).toFixed(1) : 0;
  const ps = ctx.projectStats || null;
  const sourceVisibility = ps?.source_visibility || 'unknown';
  const originalCreator = ps?.original_creator || null;
  const remixesCount = Number(ps?.stats?.remixes) || 0;
  const isOpenRemix = Boolean(originalCreator && sourceVisibility !== 'source_private');
  return {
    countedPlays: n,
    earnedUsd,
    continuousUsd,
    nextTierAt,
    nextRewardUsd,
    remaining: Math.max(0, nextTierAt - n),
    stepPct: Math.max(0, Math.min(100, Math.round(stepPct * 10) / 10)),
    step1Done: n >= 500,
    step1Pct: Math.min(100, Math.round((n / 500) * 1000) / 10),
    step1Left: Math.max(0, 500 - n),
    step2Done: n >= 5000,
    step2Pct: Math.min(100, Math.round((n / 5000) * 1000) / 10),
    step2Left: Math.max(0, 5000 - n),
    impliedAccruedUsd,
    earnedUsd80,
    impliedAccruedUsd80,
    sourceVisibility,
    originalCreator,
    remixesCount,
    isOpenRemix,
    trackedDays,
    todayUtc,
    partialDay,
    dailyPace,
    monthlyProjectedPlays,
    daysToStep1,
    daysToStep2,
    projected30dImpliedUsd,
    post5kMonthlyUsdAtPace,
    guest5m,
    total5m,
    unpaidSharePct,
    guestScenarios,
    trackedSessions,
    countedPer100Sessions,
  };
}

function emptyFunnel() {
  return { visit: 0, enter: 0, ready: 0, play: 0, s30: 0, m1: 0, m2: 0, m3: 0, m4: 0, m5: 0, s5m: 0, m10: 0, m20: 0, vis5m: 0, ret: 0 };
}

function emptyTotals() {
  return {
    days: 0,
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
      runtimeErrors: 0,
      errorSessions: 0,
      devices: { keys: 0, touch: 0, pad: 0 },
      grades: { low: 0, medium: 0, high: 0 },
      downgrades: 0,
      fps: { f60: 0, f30: 0, low30: 0 },
      loadMs: { under2s: 0, s2_5: 0, s5_10: 0, over10s: 0, failed: 0 },
      views: { third: 0, first: 0 },
      langs: { en: 0, zh: 0, es: 0 },
    },
  };
}

function mergeCounts(dst, src) {
  if (!src || typeof src !== 'object') return;
  for (const [k, v] of Object.entries(src)) {
    dst[k] = (dst[k] || 0) + (Number(v) || 0);
  }
}

function aggregateDays(dayDocs) {
  const t = emptyTotals();
  t.days = dayDocs.length;
  for (const d of dayDocs) {
    if (!d) continue;
    mergeCounts(t.funnel.signed, d.funnel?.signed);
    mergeCounts(t.funnel.guest, d.funnel?.guest);
    mergeCounts(t.time, d.time);
    mergeCounts(t.churn, d.churn);
    mergeCounts(t.modes, d.modes);
    mergeCounts(t.maps, d.maps);
    mergeCounts(t.spells.casts, d.spells?.casts);
    mergeCounts(t.spells.selects, d.spells?.selects);
    t.spells.bookOpens += Number(d.spells?.bookOpens) || 0;
    t.spells.barEdits += Number(d.spells?.barEdits) || 0;
    t.signInClicks += Number(d.signInClicks) || 0;
    mergeCounts(t.signInWhere, d.signInWhere);
    mergeCounts(t.signInOk, d.signInOk);
    mergeCounts(t.signInFail, d.signInFail);
    t.conversions += Number(d.conversions) || 0;
    t.convertedCounted += Number(d.convertedCounted) || 0;
    t.quickStarts += Number(d.quickStarts) || 0;
    t.tech.runtimeErrors += Number(d.tech?.runtimeErrors) || 0;
    t.tech.errorSessions += Number(d.tech?.errorSessions) || 0;
    mergeCounts(t.tech.devices, d.tech?.devices);
    mergeCounts(t.tech.grades, d.tech?.grades);
    t.tech.downgrades += Number(d.tech?.downgrades) || 0;
    mergeCounts(t.tech.fps, d.tech?.fps);
    mergeCounts(t.tech.loadMs, d.tech?.loadMs);
    mergeCounts(t.tech.views, d.tech?.views);
    mergeCounts(t.tech.langs, d.tech?.langs);
    for (const [k, v] of Object.entries(d.entry || {})) {
      const e = t.entry[k] || (t.entry[k] = { starts: 0, signedStarts: 0, m5: 0, signedM5: 0 });
      e.starts += Number(v.starts) || 0;
      e.signedStarts += Number(v.signedStarts) || 0;
      e.m5 += Number(v.m5) || 0;
      e.signedM5 += Number(v.signedM5) || 0;
    }
    for (const [k, v] of Object.entries(d.bosses || {})) {
      const b = t.bosses[k] || (t.bosses[k] = { starts: 0, p2: 0, wins: 0, deaths: 0, rematches: 0, quits: 0, allyStarts: 0, allyWins: 0, fightSec: 0, hpDealtPctSum: 0 });
      mergeCounts(b, v);
    }
  }
  return t;
}

function summarizeLeaderboard(statKey, bossKey, name) {
  const sbFlag = sandbox ? ['--sandbox'] : [];
  const res = tryPch(['game', 'leaderboard', project, statKey, '--limit', '100', ...sbFlag]);
  const entries = (res?.entries || []).map((e) => unpack(e.value)).filter(Boolean);
  const grades = { S: 0, A: 0, B: 0, C: 0, D: 0 };
  const times = [];
  let solo = 0;
  let ally = 0;
  let scoreSum = 0;
  for (const r of entries) {
    if (grades[r.grade] !== undefined) grades[r.grade] += 1;
    times.push(r.time);
    scoreSum += r.score;
    if (r.ally) ally += 1;
    else solo += 1;
  }
  times.sort((a, b) => a - b);
  const mid = times.length ? times[Math.floor(times.length / 2)] : null;
  const best = times.length ? times[0] : null;
  return {
    statKey,
    bossKey,
    name,
    totalWinners: Number(res?.total) || 0,
    sampled: entries.length,
    avgScore: entries.length ? Math.round(scoreSum / entries.length) : 0,
    bestTimeSec: best,
    medianTimeSec: mid,
    soloCount: solo,
    allyCount: ally,
    grades,
  };
}

function fetchSharedTelemetry() {
  const sbFlag = sandbox ? ['--sandbox'] : [];
  const listRes = tryPch(['game', 'data', 'shared', project, ...sbFlag], { shared: [] });
  const rawList = Array.isArray(listRes?.shared) ? listRes.shared : Array.isArray(listRes) ? listRes : [];
  const byKey = new Map();
  for (const item of rawList) {
    if (item && typeof item.key === 'string' && item.value !== undefined) {
      byKey.set(item.key, item.value);
    }
  }
  const readKey = (k) => {
    if (byKey.has(k)) return byKey.get(k);
    const single = tryPch(['game', 'data', 'shared', project, k, ...sbFlag]);
    if (!single) return null;
    if (single.value !== undefined) return single.value;
    if (Array.isArray(single.shared)) {
      const hit = single.shared.find((x) => x.key === k);
      if (hit && hit.value !== undefined) return hit.value;
    }
    return null;
  };
  let meta = readKey('tel:meta');
  if (!meta && rawList.some((x) => x.key === 'tel:meta')) meta = readKey('tel:meta');
  const keyNames = new Set(rawList.map((x) => x?.key).filter((k) => typeof k === 'string' && k.startsWith('tel:d:')));
  if (Array.isArray(meta?.days)) {
    for (const d of meta.days) keyNames.add(`tel:d:${d}`);
  }
  const sortedDayKeys = [...keyNames].sort().slice(-daysLimit);
  const dayDocs = sortedDayKeys.map((k) => readKey(k)).filter(Boolean);
  return { meta, dayDocs, rawKeys: rawList.length };
}

function esc(s) {
  return String(s).replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtDur(s) {
  if (!s) return '0s';
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  if (m < 60) return `${m}m ${String(r).padStart(2, '0')}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function fmtClock(sec) {
  if (sec == null) return '-';
  const m = Math.floor(sec / 60);
  const s = (sec % 60).toFixed(1).padStart(4, '0');
  return `${m}:${s}`;
}

function renderFunnelSvg(totals) {
  const w = 680;
  const h = 252;
  const padL = 132;
  const padR = 72;
  const barWMax = w - padL - padR;
  const s = totals.funnel.signed;
  const g = totals.funnel.guest;
  const combinedMax = Math.max(1, ...FUNNEL_STEPS.map(([k]) => (s[k] || 0) + (g[k] || 0)));
  const rowH = 17;
  const gap = 2;
  const rows = FUNNEL_STEPS.map(([k, label], i) => {
    const sv = s[k] || 0;
    const gv = g[k] || 0;
    const tot = sv + gv;
    const sw = Math.round((sv / combinedMax) * barWMax);
    const gw = Math.round((gv / combinedMax) * barWMax);
    const y = 8 + i * (rowH + gap);
    const isCounted = k === 's5m';
    const pct = combinedMax > 0 ? Math.round((tot / ((s.visit || 0) + (g.visit || 0) || combinedMax)) * 100) : 0;
    const labelColor = isCounted ? 'var(--primary, #e5b869)' : 'var(--foreground, #f3ede2)';
    const barColorS = isCounted ? 'var(--success, #5ec27e)' : 'var(--chart-1, #e5b869)';
    return `<g>
      <text x="${padL - 8}" y="${y + 12}" text-anchor="end" font-size="11" font-weight="${isCounted ? '700' : '500'}" fill="${labelColor}">${esc(label)}</text>
      <rect x="${padL}" y="${y + 2}" width="${barWMax}" height="12" rx="3" fill="var(--secondary, rgba(255,255,255,0.06))" />
      <rect x="${padL}" y="${y + 2}" width="${sw}" height="12" rx="3" fill="${barColorS}" />
      <rect x="${padL + sw}" y="${y + 2}" width="${gw}" height="12" rx="${sw ? 0 : 3}" fill="var(--chart-6, #7aa2f7)" opacity="0.65" />
      <text x="${padL + barWMax + 6}" y="${y + 12}" font-size="11" font-family="var(--font-mono, monospace)" fill="var(--muted-foreground, #a39b8f)">${tot} (${pct}%)</text>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="5 minute retention funnel">${rows}</svg>`;
}

function renderDailySvg(dayDocs) {
  const w = 680;
  const h = 150;
  if (!dayDocs.length) {
    return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}"><text x="${w / 2}" y="${h / 2}" text-anchor="middle" font-size="12" fill="var(--muted-foreground, #a39b8f)">No daily telemetry recorded yet</text></svg>`;
  }
  const items = dayDocs.slice(-14);
  const maxY = Math.max(1, ...items.map((d) => (d.funnel?.signed?.m5 || 0) + (d.funnel?.guest?.m5 || 0)));
  const chartW = w - 56;
  const colW = Math.floor(chartW / items.length);
  const bw = Math.max(10, Math.min(34, colW - 8));
  const baseH = 115;
  const bars = items.map((d, i) => {
    const sm5 = d.funnel?.signed?.m5 || 0;
    const gm5 = d.funnel?.guest?.m5 || 0;
    const sh = Math.round((sm5 / maxY) * 85);
    const gh = Math.round((gm5 / maxY) * 85);
    const x = 36 + i * colW + Math.floor((colW - bw) / 2);
    return `<g>
      <rect x="${x}" y="${baseH - sh - gh}" width="${bw}" height="${gh}" rx="2" fill="var(--chart-6, #7aa2f7)" opacity="0.65" />
      <rect x="${x}" y="${baseH - sh}" width="${bw}" height="${sh}" rx="2" fill="var(--success, #5ec27e)" />
      <text x="${x + bw / 2}" y="${baseH - sh - gh - 4}" text-anchor="middle" font-size="10" font-family="var(--font-mono, monospace)" fill="var(--foreground, #f3ede2)">${sm5 + gm5}</text>
      <text x="${x + bw / 2}" y="${baseH + 14}" text-anchor="middle" font-size="9" fill="var(--muted-foreground, #a39b8f)">${esc(String(d.day || '').slice(5))}</text>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" role="img" aria-label="Daily 5m plays">
    <line x1="30" y1="${baseH}" x2="${w - 16}" y2="${baseH}" stroke="var(--border, rgba(255,255,255,0.15))" />
    ${bars}
  </svg>`;
}

function fmtEta(days) {
  if (days === 0) return 'Reached!';
  if (days == null || !Number.isFinite(days)) return 'n/a';
  if (days > 999) return `~${Math.round(days / 30)}mo`;
  return `~${days}d`;
}

function fmtUsd(v) {
  const n = Number(v) || 0;
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

function pctOf(num, den) {
  return den > 0 ? Math.round((num / den) * 100) : 0;
}

function buildHtml(report) {
  const { projectStats, fund, meta, totals, dayDocs, leaderboards, generatedAt } = report;
  const hasTelemetry = totals.days > 0 || (meta?.sessions || 0) > 0;
  const s = totals.funnel.signed;
  const g = totals.funnel.guest;
  const signedVisits = s.visit || 0;
  const guestVisits = g.visit || 0;
  const totalVisited = signedVisits + guestVisits;
  const total5m = (s.m5 || 0) + (g.m5 || 0);
  const signed5mRate = pctOf(s.m5 || 0, signedVisits);
  const signed10mRate = pctOf(s.m10 || 0, signedVisits);
  const signed20mRate = pctOf(s.m20 || 0, signedVisits);
  const signedRetPct = pctOf(s.ret || 0, signedVisits);
  const guest5mRate = pctOf(g.m5 || 0, guestVisits);
  const guest10mRate = pctOf(g.m10 || 0, guestVisits);
  const guest20mRate = pctOf(g.m20 || 0, guestVisits);
  const guestRetPct = pctOf(g.ret || 0, guestVisits);
  const visCounted = meta?.visibleCountedPlays ?? s.vis5m ?? 0;
  const visMatchPct = fund.countedPlays > 0 ? Math.min(100, pctOf(Math.min(fund.countedPlays, visCounted), Math.max(fund.countedPlays, visCounted))) : 100;
  const signedAvgSec = signedVisits > 0 ? Math.round((totals.time.signedActiveSec || 0) / signedVisits) : 0;
  const guestAvgSec = guestVisits > 0 ? Math.round((totals.time.guestActiveSec || 0) / guestVisits) : 0;
  const guest5m = meta?.guest5m ?? g.m5 ?? 0;
  const signInClicks = meta?.signInClicks ?? totals.signInClicks ?? 0;
  const guestClickRate = pctOf(signInClicks, guestVisits);
  const totalWinners = leaderboards.reduce((acc, b) => acc + b.totalWinners, 0);

  const rawChurnSum = Object.values(totals.churn).reduce((acc, v) => acc + (Number(v) || 0), 0);
  const stepDrops = [
    ['Visit -> Choose/Load', Math.max(0, totalVisited - ((s.enter || 0) + (g.enter || 0))), totalVisited],
    ['Choose/Load -> Ready', Math.max(0, ((s.enter || 0) + (g.enter || 0)) - ((s.ready || 0) + (g.ready || 0))), (s.enter || 0) + (g.enter || 0)],
    ['Ready -> Play Started', Math.max(0, ((s.ready || 0) + (g.ready || 0)) - ((s.play || 0) + (g.play || 0))), (s.ready || 0) + (g.ready || 0)],
    ['Play/30s -> 1m+', Math.max(0, Math.max((s.play || 0) + (g.play || 0), (s.s30 || 0) + (g.s30 || 0)) - ((s.m1 || 0) + (g.m1 || 0))), Math.max((s.play || 0) + (g.play || 0), (s.s30 || 0) + (g.s30 || 0))],
    ['1m+ -> 3m+', Math.max(0, ((s.m1 || 0) + (g.m1 || 0)) - ((s.m3 || 0) + (g.m3 || 0))), (s.m1 || 0) + (g.m1 || 0)],
    ['3m+ -> 5m+ (Counted)', Math.max(0, ((s.m3 || 0) + (g.m3 || 0)) - total5m), (s.m3 || 0) + (g.m3 || 0)],
  ];
  const stepDropMax = Math.max(1, ...stepDrops.map((x) => x[1]));

  const churnEntries = [
    ['launcher', 'Menu (Launcher)'],
    ['loading', 'Loading world'],
    ['load_failed', 'Load / WebGL failed'],
    ['after_death', 'Quit after death'],
    ['play_0_30s', 'Play 0-30s'],
    ['play_30s_2m', 'Play 30s-2m'],
    ['play_2m_5m', 'Play 2m-5m'],
  ];
  const churnMax = Math.max(1, ...churnEntries.map(([k]) => totals.churn[k] || 0));

  const signInOkTotal = Object.values(totals.signInOk || {}).reduce((a, v) => a + (Number(v) || 0), 0);
  const signInFailTotal = Object.values(totals.signInFail || {}).reduce((a, v) => a + (Number(v) || 0), 0);
  const signInRows = Object.entries(totals.signInWhere || {})
    .sort((a, b) => b[1] - a[1]);
  const signInTotal = Math.max(1, signInRows.reduce((acc, x) => acc + x[1], 0));
  const signInMax = Math.max(1, ...signInRows.map((x) => x[1]));

  const entryRows = Object.entries(totals.entry)
    .sort((a, b) => (b[1].starts || 0) - (a[1].starts || 0))
    .slice(0, 8);

  const spellRows = Object.entries(totals.spells.casts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const spellMax = Math.max(1, ...spellRows.map((x) => x[1]));

  const loadTotal = totals.tech.loadMs.under2s + totals.tech.loadMs.s2_5 + totals.tech.loadMs.s5_10 + totals.tech.loadMs.over10s;
  const slowLoadPct = pctOf(totals.tech.loadMs.over10s, loadTotal);
  const fpsTotal = totals.tech.fps.f60 + totals.tech.fps.f30 + totals.tech.fps.low30;
  const lowFpsPct = pctOf(totals.tech.fps.low30, fpsTotal);
  const frictionAlerts = [];
  if (slowLoadPct >= 30) frictionAlerts.push(`${slowLoadPct}% loads > 10s (${totals.tech.loadMs.over10s}/${loadTotal})`);
  if (totals.tech.loadMs.failed > 0) frictionAlerts.push(`${totals.tech.loadMs.failed.toLocaleString()} load/WebGL failures logged`);
  if (lowFpsPct >= 20) frictionAlerts.push(`${lowFpsPct}% FPS samples < 30 (${totals.tech.fps.low30}/${fpsTotal})`);

  const isPrivateSource = fund.sourceVisibility === 'source_private';
  const remixBadgeText = isPrivateSource
    ? `Private Source · 100% Share · ${fund.remixesCount} remixes`
    : `Open Source · 80%/20% Remix Rule · ${fund.remixesCount} remixes`;
  const releaseVersion = projectStats?.latest_release?.version || '?';
  const gameTitle = projectStats?.name || 'Grimoire Showdown';

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Grimoire Showdown — Builders Fund &amp; Telemetry</title>
<style>
  :root { color-scheme: dark; }
  html, body {
    margin: 0;
    padding: 0;
    min-height: 100vh;
    background: radial-gradient(circle at 18% 0%, #1d162c 0%, #0e0c16 55%, #090810 100%);
    font-family: var(--font-sans, system-ui, -apple-system, BlinkMacSystemFont, sans-serif);
    color: var(--foreground, #f3ede2);
    font-size: 13px;
    line-height: 1.45;
  }
  * { box-sizing: border-box; }
  .wrap { max-width: 1140px; margin: 0 auto; padding: 20px 22px 36px; display: flex; flex-direction: column; gap: 14px; }
  .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
  @media (max-width: 820px) { .grid2, .grid3, .kpis { grid-template-columns: 1fr; } }
  .card { background: var(--card, rgba(28, 24, 42, 0.78)); border: 1px solid var(--border, rgba(241, 217, 164, 0.16)); border-radius: var(--radius, 10px); padding: 14px 16px; }
  .header-card { background: linear-gradient(135deg, rgba(40, 32, 60, 0.88), rgba(22, 18, 34, 0.9)); border-color: rgba(229, 184, 105, 0.28); }
  .header-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; }
  .header-title { font-size: 18px; font-weight: 700; letter-spacing: 0.01em; color: #f6efe3; }
  .header-sub { font-size: 12px; color: #b5ab9d; margin-top: 2px; }
  .badges { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .kpi-val { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .kpi-sub { font-size: 11px; color: var(--muted-foreground, #a39b8f); margin-top: 3px; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted-foreground, #a39b8f); }
  .hd { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
  .title { font-size: 14px; font-weight: 600; color: var(--foreground, #f3ede2); }
  .badge { font-size: 11px; padding: 3px 9px; border-radius: 99px; border: 1px solid rgba(241,217,164,0.26); background: rgba(255,255,255,0.06); color: #e5b869; white-space: nowrap; }
  .badge.ok { color: #5ec27e; border-color: rgba(94, 194, 126, 0.35); background: rgba(94, 194, 126, 0.1); }
  .badge.warn { color: #f0b44c; border-color: rgba(240, 180, 76, 0.35); background: rgba(240, 180, 76, 0.1); }
  .badge.danger { color: #f07676; border-color: rgba(240, 118, 118, 0.4); background: rgba(240, 118, 118, 0.12); }
  .badge.blue { color: #8cb4ff; border-color: rgba(140, 180, 255, 0.32); background: rgba(140, 180, 255, 0.1); }
  .tier-card { background: rgba(14, 12, 22, 0.52); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 8px; padding: 11px 13px; }
  .tier-card.done { border-color: rgba(94, 194, 126, 0.4); }
  .tier-head { display: flex; justify-content: space-between; align-items: baseline; gap: 6px; }
  .tier-name { font-size: 12px; font-weight: 600; color: #f3ede2; }
  .tier-amt { font-size: 14px; font-weight: 700; color: #5ec27e; font-variant-numeric: tabular-nums; }
  .bar-track { height: 9px; border-radius: 99px; background: rgba(255,255,255,0.08); overflow: hidden; margin: 8px 0 6px; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, #e5b869, #5ec27e); }
  .tier-row { display: flex; justify-content: space-between; gap: 8px; font-size: 11px; color: #a39b8f; }
  .pace-strip { margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 12px; color: #d6cec0; }
  .pace-strip b { color: #e5b869; }
  .mini-bar { display: grid; grid-template-columns: 158px 1fr 78px; align-items: center; gap: 8px; margin: 6px 0; font-size: 12px; }
  .mini-bar span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-track { height: 8px; border-radius: 99px; background: rgba(255,255,255,0.07); overflow: hidden; }
  .mini-fill { height: 100%; border-radius: 99px; background: #e5b869; }
  .mini-fill.alt { background: #e05a5a; }
  .mini-fill.blue { background: #7aa2f7; }
  .mini-fill.green { background: #5ec27e; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #a39b8f; padding: 4px 6px 6px; border-bottom: 1px solid rgba(255,255,255,0.12); }
  td { padding: 6px; border-bottom: 1px solid rgba(255,255,255,0.06); font-variant-numeric: tabular-nums; }
  td.num, th.num { text-align: right; }
  .gstrip { display: inline-flex; height: 8px; width: 64px; border-radius: 4px; overflow: hidden; vertical-align: middle; background: rgba(255,255,255,0.08); }
  .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11px; color: #a39b8f; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
  .kv { display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 12px; }
  .kv span b { font-weight: 600; color: #e5b869; }
  .callout { margin-top: 10px; padding: 9px 12px; border-radius: 8px; border: 1px solid rgba(240, 180, 76, 0.35); background: rgba(240, 180, 76, 0.08); font-size: 12px; color: #f6d58f; }
  .callout.danger { border-color: rgba(240, 118, 118, 0.42); background: rgba(240, 118, 118, 0.1); color: #f6b2b2; }
  .split-box { margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.08); display: flex; flex-direction: column; gap: 5px; font-size: 12px; }
  .rule-box { background: rgba(14, 12, 22, 0.52); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 8px; padding: 11px 13px; }
  .rule-box h4 { margin: 0 0 6px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #e5b869; }
  .rule-box ul { margin: 0; padding-left: 16px; color: #d6cec0; font-size: 12px; }
  .rule-box li { margin: 4px 0; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
</style>
</head>
<body>
<div class="wrap">
  <div class="card header-card">
    <div class="header-row">
      <div>
        <div class="header-title">${esc(gameTitle)} — Patch Builders Fund &amp; Telemetry</div>
        <div class="header-sub">Project <span class="mono">${esc(report.project)}</span> · Updated ${esc(generatedAt.replace('T', ' ').slice(0, 19))} UTC · Window: ${fund.trackedDays}d (${report.rawSharedKeys} shared keys)</div>
      </div>
      <div class="badges">
        <span class="badge ${sandbox ? 'warn' : hasTelemetry ? 'ok' : ''}">${sandbox ? 'SANDBOX TEST DATA' : hasTelemetry ? `LIVE v${esc(releaseVersion)}` : `LIVE READY · v${esc(releaseVersion)}`}</span>
        <span class="badge blue">${esc(remixBadgeText)}</span>
        <span class="badge">Paid 2x / Month · $400/mo AI Grant</span>
      </div>
    </div>
  </div>

  <div class="card">
    <div class="hd">
      <div class="title">Builders Fund Payout Ladder &amp; Run-Rate (5+ min/day, signed-in)</div>
      <span class="lbl">1 counted play = 1 signed-in player &ge; 5 min/day · lifetime per game</span>
    </div>
    <div class="grid3">
      <div class="tier-card ${fund.step1Done ? 'done' : ''}">
        <div class="tier-head"><span class="tier-name">Step 1 · 500 Counted Plays</span><span class="tier-amt">$100</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${fund.step1Pct}%"></div></div>
        <div class="tier-row">
          <span><b>${fund.countedPlays.toLocaleString()}</b> / 500 (${fund.step1Pct}%)</span>
          <span>${fund.step1Done ? 'Unlocked!' : `${fund.step1Left.toLocaleString()} left · ETA ${fmtEta(fund.daysToStep1)}`}</span>
        </div>
      </div>
      <div class="tier-card ${fund.step2Done ? 'done' : ''}">
        <div class="tier-head"><span class="tier-name">Step 2 · 5,000 Counted Plays</span><span class="tier-amt">+$500 ($600 total)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${fund.step2Pct}%"></div></div>
        <div class="tier-row">
          <span><b>${fund.countedPlays.toLocaleString()}</b> / 5,000 (${fund.step2Pct}%)</span>
          <span>${fund.step2Done ? 'Unlocked!' : `${fund.step2Left.toLocaleString()} left · ETA ${fmtEta(fund.daysToStep2)}`}</span>
        </div>
      </div>
      <div class="tier-card">
        <div class="tier-head"><span class="tier-name">Continuous · $20 / 1,000 (2&cent; ea)</span><span class="tier-amt">${fmtUsd(fund.earnedUsd)} paid tier</span></div>
        <div class="tier-row" style="margin-top:8px">
          <span>Implied accrued (100%): <b>${fmtUsd(fund.impliedAccruedUsd)}</b></span>
          <span>If 80% remix: <b>${fmtUsd(fund.impliedAccruedUsd80)}</b></span>
        </div>
        <div class="tier-row" style="margin-top:6px">
          <span>No monthly cap · 30d run-rate value: <b>+${fmtUsd(fund.projected30dImpliedUsd)}</b></span>
          <span>Post-5k at pace: <b>${fmtUsd(fund.post5kMonthlyUsdAtPace)}/mo</b></span>
        </div>
      </div>
    </div>
    <div class="pace-strip">
      <span>Observed Pace: <b>${fund.dailyPace}/day</b>${fund.partialDay ? ' (partial day 1)' : ` (${fund.trackedDays}d avg)`}</span>
      <span>30d Projected: <b>${fund.monthlyProjectedPlays.toLocaleString()} counted plays</b></span>
      <span>Yield: <b>${fund.countedPer100Sessions} counted / 100 sessions</b></span>
      <span>Milestone Next: <b>${fund.nextTierAt.toLocaleString()}</b> (+$${fund.nextRewardUsd}, ${fund.remaining.toLocaleString()} left)</span>
    </div>
  </div>

  <div class="kpis">
    <div class="card">
      <div class="lbl">Counted Plays (5m+ Signed)</div>
      <div class="kpi-val" style="color:#5ec27e">${fund.countedPlays.toLocaleString()}</div>
      <div class="kpi-sub">${signed5mRate}% of ${signedVisits} signed visits &middot; ${visMatchPct}% active/vis match</div>
    </div>
    <div class="card">
      <div class="lbl">Unpaid 5m+ Guests</div>
      <div class="kpi-val" style="color:#7aa2f7">${guest5m.toLocaleString()}</div>
      <div class="kpi-sub">${fund.unpaidSharePct}% of 5m+ plays unpaid &middot; ${signInClicks} sign-in clicks (${guestClickRate}%)</div>
    </div>
    <div class="card">
      <div class="lbl">Signed vs Guest Avg Active</div>
      <div class="kpi-val">${fmtDur(signedAvgSec)} / ${fmtDur(guestAvgSec)}</div>
      <div class="kpi-sub">Returning: Signed ${signedRetPct}% &middot; Guest ${guestRetPct}% (${totals.time.sessions} sessions)</div>
    </div>
    <div class="card">
      <div class="lbl">Patch Store Totals</div>
      <div class="kpi-val">${(projectStats?.stats?.plays ?? 0).toLocaleString()}</div>
      <div class="kpi-sub">${(projectStats?.stats?.views ?? 0).toLocaleString()} views &middot; ${(projectStats?.stats?.likes ?? 0).toLocaleString()} likes &middot; ${totalWinners} LB winners</div>
    </div>
  </div>

  <div class="grid2">
    <div class="card">
      <div class="hd">
        <div class="title">Guest 5m+ Conversion Opportunity &amp; Quality Split</div>
        <span class="badge ${fund.unpaidSharePct >= 40 ? 'warn' : 'ok'}">${fund.unpaidSharePct}% 5m+ unpaid</span>
      </div>
      <table>
        <thead><tr><th>If Guests Sign In</th><th class="num">+Counted</th><th class="num">Pace/d</th><th class="num">Step 1</th><th class="num">Step 2</th><th class="num">+Implied</th></tr></thead>
        <tbody>
          <tr><td>Current Baseline (0%)</td><td class="num">+0</td><td class="num">${fund.dailyPace}/d</td><td class="num">${fmtEta(fund.daysToStep1)}</td><td class="num">${fmtEta(fund.daysToStep2)}</td><td class="num">$0</td></tr>
          ${fund.guestScenarios.map((sc) => `<tr><td>Convert ${sc.pct}% of 5m+ Guests</td><td class="num" style="color:#5ec27e">+${sc.extraPlays}</td><td class="num">${sc.newDailyPace}/d</td><td class="num">${fmtEta(sc.newDaysToStep1)}</td><td class="num">${fmtEta(sc.newDaysToStep2)}</td><td class="num">+${fmtUsd(sc.extraImpliedUsd)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div class="split-box">
        <div><b style="color:#5ec27e">Signed (${signedVisits}):</b> 5m+ ${signed5mRate}% &middot; 10m+ ${signed10mRate}% &middot; 20m+ ${signed20mRate}% &middot; Returning ${signedRetPct}% &middot; Avg ${fmtDur(signedAvgSec)}</div>
        <div><b style="color:#7aa2f7">Guest (${guestVisits}):</b> 5m+ ${guest5mRate}% &middot; 10m+ ${guest10mRate}% &middot; 20m+ ${guest20mRate}% &middot; Returning ${guestRetPct}% &middot; Avg ${fmtDur(guestAvgSec)}</div>
      </div>
    </div>
    <div class="card">
      <div class="hd">
        <div class="title">Sign-In Trigger Breakdown (signInWhere)</div>
        <span class="lbl">${signInClicks.toLocaleString()} total clicks</span>
      </div>
      ${signInRows.length ? signInRows.map(([k, v]) => {
        const w = Math.round((v / signInMax) * 100);
        const share = pctOf(v, signInTotal);
        const ok = Number(totals.signInOk?.[k]) || 0;
        return `<div class="mini-bar"><span title="${esc(k)}">${esc(SIGNIN_LABELS[k] || k)}</span><div class="mini-track"><div class="mini-fill green" style="width:${w}%"></div></div><span style="text-align:right" class="mono">${v} (${share}%) &middot; ${ok} ok</span></div>`;
      }).join('') : '<div class="kpi-sub">No sign-in prompt clicks recorded yet.</div>'}
      <div class="kpi-sub">Sign-in success: ${signInOkTotal} ok / ${signInFailTotal} not (${pctOf(signInOkTotal, signInOkTotal + signInFailTotal)}%) &middot; in-session conversions ${totals.conversions} &middot; converted players reaching 5 signed minutes ${totals.convertedCounted} &middot; Play now starts ${totals.quickStarts}</div>
    </div>
  </div>

  <div class="card">
    <div class="hd">
      <div class="title">5-Minute Retention Funnel (Unique Player-Days)</div>
      <div class="legend">
        <span><i class="dot" style="background:#e5b869"></i>Signed-in (${signedVisits})</span>
        <span><i class="dot" style="background:#5ec27e"></i>5m Counted (${s.s5m || fund.countedPlays})</span>
        <span><i class="dot" style="background:#7aa2f7;opacity:0.75"></i>Guest (${guestVisits}, ${g.m5 || 0} at 5m+)</span>
      </div>
    </div>
    ${renderFunnelSvg(totals)}
  </div>

  <div class="grid2">
    <div class="card">
      <div class="hd"><div class="title">Daily Counted Plays (5m+)</div><span class="lbl">Last ${Math.min(14, dayDocs.length)} days</span></div>
      ${renderDailySvg(dayDocs)}
    </div>
    <div class="card">
      <div class="hd">
        <div class="title">${rawChurnSum > 0 ? 'Where Sub-5m Players Drop Off' : 'Funnel Step-to-Step Drop-Off'}</div>
        <span class="lbl">${rawChurnSum > 0 ? `${total5m} converted / ${totalVisited} total` : 'Derived from funnel (exit beacons: 0)'}</span>
      </div>
      ${rawChurnSum > 0 ? churnEntries.map(([k, label]) => {
        const v = totals.churn[k] || 0;
        const w = Math.round((v / churnMax) * 100);
        return `<div class="mini-bar"><span>${esc(label)}</span><div class="mini-track"><div class="mini-fill alt" style="width:${w}%"></div></div><span style="text-align:right" class="mono">${v}</span></div>`;
      }).join('') : stepDrops.map(([label, drop, base]) => {
        const w = Math.round((drop / stepDropMax) * 100);
        const dropPct = pctOf(drop, base);
        return `<div class="mini-bar"><span>${esc(label)}</span><div class="mini-track"><div class="mini-fill alt" style="width:${w}%"></div></div><span style="text-align:right" class="mono">${drop} (-${dropPct}%)</span></div>`;
      }).join('')}
    </div>
  </div>

  <div class="card">
    <div class="hd"><div class="title">Boss Combat &amp; Live Patch Leaderboards</div><span class="lbl">All 5 Bosses + Rival</span></div>
    <table>
      <thead><tr><th>Fight</th><th class="num">LB Wins</th><th class="num">Med. Time</th><th>S / A / B / C / D</th><th class="num">Solo%</th><th class="num">Room Starts</th><th class="num">Wins</th><th class="num">Deaths</th><th class="num">Rematches</th><th class="num">P2%</th><th class="num">Avg Fight</th></tr></thead>
      <tbody>
        ${leaderboards.map((b) => {
          const rm = totals.bosses[b.bossKey] || { starts: 0, wins: 0, deaths: 0, p2: 0, rematches: 0, quits: 0, fightSec: 0 };
          const soloPct = b.sampled ? Math.round((b.soloCount / b.sampled) * 100) : 0;
          const p2Pct = rm.starts ? Math.round((rm.p2 / rm.starts) * 100) : 0;
          const finished = (rm.wins || 0) + (rm.deaths || 0) + (rm.quits || 0);
          const avgFight = finished > 0 ? fmtDur(Math.round((rm.fightSec || 0) / finished)) : '-';
          const gTot = Math.max(1, b.sampled);
          const gSegs = [
            ['#ffd76a', b.grades.S],
            ['#5ec27e', b.grades.A],
            ['#7aa2f7', b.grades.B],
            ['#e5b869', b.grades.C],
            ['#c97a7a', b.grades.D],
          ].map(([col, cnt]) => `<span style="width:${(cnt / gTot) * 100}%;background:${col}"></span>`).join('');
          return `<tr>
            <td><b>${esc(b.name)}</b></td>
            <td class="num">${b.totalWinners}</td>
            <td class="num">${fmtClock(b.medianTimeSec)}</td>
            <td><span class="gstrip" title="S:${b.grades.S} A:${b.grades.A} B:${b.grades.B} C:${b.grades.C} D:${b.grades.D}">${gSegs}</span> <span style="font-size:10px;color:#a39b8f">${b.grades.S}S/${b.grades.A}A</span></td>
            <td class="num">${b.sampled ? `${soloPct}%` : '-'}</td>
            <td class="num">${rm.starts || 0}</td>
            <td class="num">${rm.wins || 0}</td>
            <td class="num">${rm.deaths || 0}</td>
            <td class="num">${rm.rematches || 0}</td>
            <td class="num">${rm.starts ? `${p2Pct}%` : '-'}</td>
            <td class="num">${avgFight}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>

  <div class="grid2">
    <div class="card">
      <div class="hd"><div class="title">Entry Mode/Boss -&gt; 5m+ Conversion</div><span class="lbl">First choice</span></div>
      ${entryRows.length ? `<table><thead><tr><th>Entry</th><th class="num">Starts</th><th class="num">Signed</th><th class="num">5m+ (Signed)</th><th class="num">Conv.</th></tr></thead><tbody>
        ${entryRows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.starts}</td><td class="num">${v.signedStarts}</td><td class="num">${v.m5} (${v.signedM5})</td><td class="num">${v.starts ? Math.round((v.m5 / v.starts) * 100) : 0}%</td></tr>`).join('')}
      </tbody></table>` : '<div class="kpi-sub">Waiting for first telemetry sessions.</div>'}
    </div>
    <div class="card">
      <div class="hd"><div class="title">Top Spells Cast &amp; Book Usage</div><span class="lbl">Book ${totals.spells.bookOpens} · Bar ${totals.spells.barEdits}</span></div>
      ${spellRows.length ? spellRows.map(([k, v]) => {
        const w = Math.round((v / spellMax) * 100);
        return `<div class="mini-bar"><span>${esc(k)}</span><div class="mini-track"><div class="mini-fill blue" style="width:${w}%"></div></div><span style="text-align:right" class="mono">${v}</span></div>`;
      }).join('') : '<div class="kpi-sub">Waiting for spell cast data.</div>'}
    </div>
  </div>

  <div class="card">
    <div class="hd"><div class="title">Technical Health, Devices, Maps &amp; Languages</div><span class="lbl">Downgrades: ${totals.tech.downgrades} · Load Fails: ${totals.tech.loadMs.failed} · Runtime errors: ${totals.tech.runtimeErrors} in ${totals.tech.errorSessions} sessions</span></div>
    <div class="kv">
      <span>Devices: <b>Keys ${totals.tech.devices.keys}</b> · Touch ${totals.tech.devices.touch} · Pad ${totals.tech.devices.pad}</span>
      <span>Maps: <b>Meadow ${totals.maps.meadow}</b> · Vale ${totals.maps.vale} · Shibuya ${totals.maps.shibuya}</span>
      <span>FPS: <b>60+ (${totals.tech.fps.f60})</b> · 30+ (${totals.tech.fps.f30}) · &lt;30 (${totals.tech.fps.low30})</span>
      <span>Load: <b>&lt;2s (${totals.tech.loadMs.under2s})</b> · 2-5s (${totals.tech.loadMs.s2_5}) · 5-10s (${totals.tech.loadMs.s5_10}) · &gt;10s (${totals.tech.loadMs.over10s})</span>
      <span>Grades: <b>High ${totals.tech.grades.high}</b> · Med ${totals.tech.grades.medium} · Low ${totals.tech.grades.low}</span>
      <span>View: <b>3rd ${totals.tech.views.third}</b> · 1st ${totals.tech.views.first}</span>
      <span>Lang: <b>EN ${totals.tech.langs.en}</b> · ZH ${totals.tech.langs.zh} · ES ${totals.tech.langs.es}</span>
    </div>
    ${frictionAlerts.length ? `<div class="callout ${totals.tech.loadMs.failed > 0 || slowLoadPct >= 50 ? 'danger' : ''}"><b>Retention Friction Alert:</b> ${esc(frictionAlerts.join(' · '))}. Slow loads and low-FPS stalls drop players before reaching the 5-minute counted threshold.</div>` : ''}
  </div>

  <div class="card">
    <div class="hd"><div class="title">Patch Builders Fund Playbook &amp; Operations</div><span class="lbl">builders.patch.gg</span></div>
    <div class="grid3">
      <div class="rule-box">
        <h4>Payout &amp; Remix Split</h4>
        <ul>
          <li><b>Counted play:</b> signed-in player &ge; 5 min/day, max 1/player/game/day, tracked over full game lifetime.</li>
          <li><b>Tiers:</b> $100 at 500 · +$500 at 5,000 · $20 / 1,000 (2&cent;) after, uncapped, paid <b>2&times;/month</b> (Analytics &rarr; Earnings).</li>
          <li><b>Remixes (1-hop):</b> open remix keeps 80% / 20% to direct parent; 20% inbound on direct remixes of your open games.</li>
        </ul>
      </div>
      <div class="rule-box">
        <h4>$400/mo AI Grant &amp; Compliance</h4>
        <ul>
          <li><b>Receipts:</b> upfront $400/mo for Claude/Codex/Cursor; forward subscription receipts to <span class="mono">builders-fund@patch.gg</span>.</li>
          <li><b>Anonymized chat sharing:</b> turn on via <span class="mono">pch</span> once command launches (game folder only, scrubbed locally).</li>
          <li><b>Eligibility:</b> Patch-exclusive to earn · real players only (no bots, alts, or paid/rewarded plays).</li>
        </ul>
      </div>
      <div class="rule-box">
        <h4>Cadence, Growth &amp; Channels</h4>
        <ul>
          <li><b>Monthly ship:</b> publish &ge; 1 game/month (or notify team + share private releases for larger projects).</li>
          <li><b>Promotion:</b> post each playable build in <span class="mono">#games</span> to qualify for Discord/social push and Featured Games.</li>
          <li><b>Links:</b> <span class="mono">patch.gg/builders-fund/terms</span> · Discord <span class="mono">#start-here</span>, <span class="mono">#builders</span>, <span class="mono">#games</span>.</li>
        </ul>
      </div>
    </div>
  </div>
</div>
</body>
</html>`;
}

const generatedAt = new Date().toISOString();
const projectStats = tryPch(['project', 'view', project]);
const leaderboards = BOSS_LIST.map(([stat, key, name]) => summarizeLeaderboard(stat, key, name));
const { meta, dayDocs, rawKeys } = fetchSharedTelemetry();
const totals = aggregateDays(dayDocs);
const countedPlays = Number(meta?.countedPlays) || totals.funnel.signed.m5;
const fund = fundProgress(countedPlays, {
  guest5m: meta?.guest5m ?? totals.funnel.guest.m5,
  dayDocs,
  meta,
  projectStats,
  generatedAt,
  sessions: meta?.sessions ?? totals.time.sessions,
});

const report = {
  generatedAt,
  project,
  sandbox,
  rawSharedKeys: rawKeys,
  projectStats: projectStats ? {
    name: projectStats.name,
    handle: projectStats.handle,
    source_visibility: projectStats.source_visibility,
    original_creator: projectStats.original_creator,
    code_license: projectStats.code_license,
    art_license: projectStats.art_license,
    created_at: projectStats.created_at,
    urls: projectStats.urls,
    latest_release: projectStats.latest_release,
    stats: projectStats.stats,
  } : null,
  fund,
  meta,
  totals,
  dayDocs,
  leaderboards,
};

mkdirSync(outDir, { recursive: true });
const jsonPath = jsonOut ? resolve(jsonOut) : resolve(outDir, 'latest.json');
mkdirSync(dirname(jsonPath), { recursive: true });
writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`);
const htmlPath = resolve(outDir, 'dashboard.html');
writeFileSync(htmlPath, buildHtml(report));

const topSignIn = Object.entries(totals.signInWhere || {})
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3)
  .map(([k, v]) => `${k}:${v}`)
  .join(' ');
console.log(`=== Grimoire Showdown Telemetry (${project}, ${sandbox ? 'SANDBOX' : 'LIVE'}) ===`);
console.log(`Patch stats: ${projectStats?.stats?.plays ?? 0} plays, ${projectStats?.stats?.views ?? 0} views, ${projectStats?.stats?.likes ?? 0} likes, ${projectStats?.stats?.remixes ?? 0} remixes (v${projectStats?.latest_release?.version ?? '?'}, ${fund.sourceVisibility})`);
console.log(`Builders Fund (5m+/day signed-in): ${fund.countedPlays} counted plays | $${fund.earnedUsd} tier ($${fund.impliedAccruedUsd} implied) | pace ${fund.dailyPace}/d | Step 1 ETA ${fmtEta(fund.daysToStep1)} | Step 2 ETA ${fmtEta(fund.daysToStep2)}`);
console.log(`Guest 5m+ plays: ${fund.guest5m} (${fund.unpaidSharePct}% unpaid) | Sign-in clicks: ${meta?.signInClicks ?? totals.signInClicks} (${topSignIn || 'none'}) | Visible 5m+ signed: ${meta?.visibleCountedPlays ?? totals.funnel.signed.vis5m} | Days: ${dayDocs.length} (${rawKeys} shared keys)`);
console.log(`Sign-in results: ${Object.values(totals.signInOk || {}).reduce((a, v) => a + v, 0)} ok / ${Object.values(totals.signInFail || {}).reduce((a, v) => a + v, 0)} not | conversions ${totals.conversions} | converted to 5 signed min ${totals.convertedCounted} | Play now ${totals.quickStarts} | runtime errors ${totals.tech.runtimeErrors} in ${totals.tech.errorSessions} sessions`);
console.log(`Funnel (signed / guest): ${FUNNEL_STEPS.map(([k, l]) => `${l}=${totals.funnel.signed[k]}/${totals.funnel.guest[k]}`).join(' | ')}`);
console.log(`Leaderboards: ${leaderboards.map((b) => `${b.bossKey}:${b.totalWinners}(med ${fmtClock(b.medianTimeSec)})`).join('  ')}`);
console.log(`Wrote JSON: ${jsonPath}`);
console.log(`Wrote HTML: ${htmlPath}`);
