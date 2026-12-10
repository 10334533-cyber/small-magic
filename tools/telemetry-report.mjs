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
  ['m5', '5m+ (Counted)'],
  ['m10', '10m+'],
  ['m20', '20m+'],
];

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

function fundProgress(n) {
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
  return {
    countedPlays: n,
    earnedUsd,
    continuousUsd,
    nextTierAt,
    nextRewardUsd,
    remaining: Math.max(0, nextTierAt - n),
    stepPct: Math.max(0, Math.min(100, Math.round(stepPct * 10) / 10)),
  };
}

function emptyFunnel() {
  return { visit: 0, enter: 0, ready: 0, play: 0, s30: 0, m1: 0, m2: 0, m3: 0, m4: 0, m5: 0, m10: 0, m20: 0, vis5m: 0, ret: 0 };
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
    tech: {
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
  const h = 230;
  const padL = 110;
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
    const isCounted = k === 'm5';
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

function buildHtml(report) {
  const { projectStats, fund, meta, totals, dayDocs, leaderboards } = report;
  const hasTelemetry = totals.days > 0 || (meta?.sessions || 0) > 0;
  const totalVisited = totals.funnel.signed.visit + totals.funnel.guest.visit;
  const total5m = totals.funnel.signed.m5 + totals.funnel.guest.m5;
  const signedVisits = totals.funnel.signed.visit;
  const signed5mRate = signedVisits > 0 ? Math.round((totals.funnel.signed.m5 / signedVisits) * 100) : 0;
  const avgActiveSec = totals.time.sessions > 0 ? Math.round((totals.time.signedActiveSec + totals.time.guestActiveSec) / totals.time.sessions) : 0;
  const guest5m = meta?.guest5m ?? totals.funnel.guest.m5;
  const signInClicks = meta?.signInClicks ?? totals.signInClicks;
  const totalWinners = leaderboards.reduce((s, b) => s + b.totalWinners, 0);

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

  const entryRows = Object.entries(totals.entry)
    .sort((a, b) => (b[1].starts || 0) - (a[1].starts || 0))
    .slice(0, 8);

  const spellRows = Object.entries(totals.spells.casts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  const spellMax = Math.max(1, ...spellRows.map((x) => x[1]));

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Grimoire Showdown Telemetry</title>
<style>
  :root { color-scheme: dark; }
  html, body { margin: 0; padding: 0; font-family: var(--font-sans, system-ui, -apple-system, sans-serif); color: var(--foreground, #f3ede2); font-size: 13px; line-height: 1.4; }
  * { box-sizing: border-box; }
  .wrap { display: flex; flex-direction: column; gap: 12px; width: 100%; }
  .grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
  @media (max-width: 540px) { .grid2, .kpis { grid-template-columns: 1fr; } }
  .card { background: var(--card, rgba(28, 24, 40, 0.72)); border: 1px solid var(--border, rgba(241, 217, 164, 0.16)); border-radius: var(--radius, 10px); padding: 14px 16px; }
  .kpi-val { font-size: 22px; font-weight: 700; font-variant-numeric: tabular-nums; margin-top: 2px; }
  .kpi-sub { font-size: 11px; color: var(--muted-foreground, #a39b8f); margin-top: 2px; }
  .lbl { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted-foreground, #a39b8f); }
  .hd { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; }
  .title { font-size: 14px; font-weight: 600; color: var(--foreground, #f3ede2); }
  .badge { font-size: 11px; padding: 2px 8px; border-radius: 99px; border: 1px solid var(--border, rgba(241,217,164,0.25)); background: var(--secondary, rgba(255,255,255,0.06)); color: var(--primary, #e5b869); }
  .badge.ok { color: var(--success, #5ec27e); }
  .badge.warn { color: var(--warning, #e5a93c); }
  .bar-track { height: 10px; border-radius: 99px; background: var(--secondary, rgba(255,255,255,0.08)); overflow: hidden; margin: 8px 0 6px; }
  .bar-fill { height: 100%; background: linear-gradient(90deg, var(--primary, #e5b869), var(--success, #5ec27e)); }
  .tier-row { display: flex; justify-content: space-between; font-size: 11px; color: var(--muted-foreground, #a39b8f); }
  .mini-bar { display: grid; grid-template-columns: 112px 1fr 48px; align-items: center; gap: 8px; margin: 5px 0; font-size: 12px; }
  .mini-track { height: 8px; border-radius: 99px; background: var(--secondary, rgba(255,255,255,0.07)); overflow: hidden; }
  .mini-fill { height: 100%; border-radius: 99px; background: var(--chart-1, #e5b869); }
  .mini-fill.alt { background: var(--chart-2, #e05a5a); }
  .mini-fill.blue { background: var(--chart-6, #7aa2f7); }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted-foreground, #a39b8f); padding: 4px 6px 6px; border-bottom: 1px solid var(--border, rgba(255,255,255,0.12)); }
  td { padding: 6px; border-bottom: 1px solid var(--border, rgba(255,255,255,0.06)); font-variant-numeric: tabular-nums; }
  td.num, th.num { text-align: right; }
  .gstrip { display: inline-flex; height: 8px; width: 64px; border-radius: 4px; overflow: hidden; vertical-align: middle; background: var(--secondary, rgba(255,255,255,0.08)); }
  .legend { display: flex; gap: 14px; font-size: 11px; color: var(--muted-foreground, #a39b8f); }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin-right: 4px; vertical-align: -1px; }
  .kv { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12px; }
  .kv span b { font-weight: 600; color: var(--primary, #e5b869); }
</style>
</head>
<body>
<div class="wrap">
  <div class="card">
    <div class="hd">
      <div class="title">Patch Builders Fund — Counted Plays (5+ min/day, signed-in)</div>
      <span class="badge ${sandbox ? 'warn' : hasTelemetry ? 'ok' : ''}">${sandbox ? 'SANDBOX TEST DATA' : hasTelemetry ? `LIVE v${esc(projectStats?.latest_release?.version || '?')}` : `LIVE READY · PUBLISH AFTER v${esc(projectStats?.latest_release?.version || '?')}`}</span>
    </div>
    <div class="bar-track"><div class="bar-fill" style="width:${fund.stepPct}%"></div></div>
    <div class="tier-row">
      <span>Current: <b>${fund.countedPlays}</b> counted plays (${fund.earnedUsd} USD earned)</span>
      <span>Next milestone: <b>${fund.nextTierAt.toLocaleString()}</b> (+$${fund.nextRewardUsd} · ${fund.remaining.toLocaleString()} left)</span>
    </div>
  </div>

  <div class="kpis">
    <div class="card">
      <div class="lbl">Counted Plays (5m+)</div>
      <div class="kpi-val" style="color:var(--success,#5ec27e)">${fund.countedPlays.toLocaleString()}</div>
      <div class="kpi-sub">${signed5mRate}% of signed visits · vis5m ${meta?.visibleCountedPlays ?? totals.funnel.signed.vis5m}</div>
    </div>
    <div class="card">
      <div class="lbl">Guest 5m+ (Non-Paid)</div>
      <div class="kpi-val" style="color:var(--chart-6,#7aa2f7)">${guest5m.toLocaleString()}</div>
      <div class="kpi-sub">Stayed 5m+ as guest &middot; ${signInClicks.toLocaleString()} sign-in clicks</div>
    </div>
    <div class="card">
      <div class="lbl">Avg Active / Session</div>
      <div class="kpi-val">${fmtDur(avgActiveSec)}</div>
      <div class="kpi-sub">${totals.time.sessions.toLocaleString()} tracked sessions (${totalVisited.toLocaleString()} players)</div>
    </div>
    <div class="card">
      <div class="lbl">Patch Store Totals</div>
      <div class="kpi-val">${(projectStats?.stats?.plays ?? 0).toLocaleString()}</div>
      <div class="kpi-sub">${(projectStats?.stats?.views ?? 0).toLocaleString()} views · ${totalWinners} boss winners</div>
    </div>
  </div>

  <div class="card">
    <div class="hd">
      <div class="title">5-Minute Retention Funnel (Unique Player-Days)</div>
      <div class="legend">
        <span><i class="dot" style="background:var(--chart-1,#e5b869)"></i>Signed-in</span>
        <span><i class="dot" style="background:var(--success,#5ec27e)"></i>5m Counted Target</span>
        <span><i class="dot" style="background:var(--chart-6,#7aa2f7);opacity:0.75"></i>Guest</span>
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
      <div class="hd"><div class="title">Where Sub-5m Players Drop Off</div><span class="lbl">${total5m} converted / ${totalVisited} total</span></div>
      ${churnEntries.map(([k, label]) => {
        const v = totals.churn[k] || 0;
        const w = Math.round((v / churnMax) * 100);
        return `<div class="mini-bar"><span>${esc(label)}</span><div class="mini-track"><div class="mini-fill alt" style="width:${w}%"></div></div><span style="text-align:right;font-family:var(--font-mono,monospace)">${v}</span></div>`;
      }).join('')}
    </div>
  </div>

  <div class="card">
    <div class="hd"><div class="title">Boss Combat & Live Patch Leaderboards</div><span class="lbl">All 5 Bosses + Rival</span></div>
    <table>
      <thead><tr><th>Fight</th><th class="num">LB Wins</th><th class="num">Med. Time</th><th>S / A / B / C / D</th><th class="num">Solo%</th><th class="num">Room Starts</th><th class="num">Deaths</th><th class="num">P2%</th></tr></thead>
      <tbody>
        ${leaderboards.map((b) => {
          const rm = totals.bosses[b.bossKey] || { starts: 0, wins: 0, deaths: 0, p2: 0, rematches: 0 };
          const soloPct = b.sampled ? Math.round((b.soloCount / b.sampled) * 100) : 0;
          const p2Pct = rm.starts ? Math.round((rm.p2 / rm.starts) * 100) : 0;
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
            <td><span class="gstrip" title="S:${b.grades.S} A:${b.grades.A} B:${b.grades.B} C:${b.grades.C} D:${b.grades.D}">${gSegs}</span> <span style="font-size:10px;color:var(--muted-foreground,#a39b8f)">${b.grades.S}S/${b.grades.A}A</span></td>
            <td class="num">${b.sampled ? `${soloPct}%` : '-'}</td>
            <td class="num">${rm.starts}</td>
            <td class="num">${rm.deaths}</td>
            <td class="num">${rm.starts ? `${p2Pct}%` : '-'}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>

  <div class="grid2">
    <div class="card">
      <div class="hd"><div class="title">Entry Mode/Boss -> 5m+ Conversion</div><span class="lbl">First choice</span></div>
      ${entryRows.length ? `<table><thead><tr><th>Entry</th><th class="num">Starts</th><th class="num">5m+</th><th class="num">Conv.</th></tr></thead><tbody>
        ${entryRows.map(([k, v]) => `<tr><td>${esc(k)}</td><td class="num">${v.starts}</td><td class="num">${v.m5}</td><td class="num">${v.starts ? Math.round((v.m5 / v.starts) * 100) : 0}%</td></tr>`).join('')}
      </tbody></table>` : '<div class="kpi-sub">Waiting for first telemetry sessions.</div>'}
    </div>
    <div class="card">
      <div class="hd"><div class="title">Top Spells Cast & Book Usage</div><span class="lbl">Book ${totals.spells.bookOpens} · Bar ${totals.spells.barEdits}</span></div>
      ${spellRows.length ? spellRows.map(([k, v]) => {
        const w = Math.round((v / spellMax) * 100);
        return `<div class="mini-bar"><span>${esc(k)}</span><div class="mini-track"><div class="mini-fill blue" style="width:${w}%"></div></div><span style="text-align:right;font-family:var(--font-mono,monospace)">${v}</span></div>`;
      }).join('') : '<div class="kpi-sub">Waiting for spell cast data.</div>'}
    </div>
  </div>

  <div class="card">
    <div class="hd"><div class="title">Technical Health, Devices, Maps & Languages</div><span class="lbl">Downgrades: ${totals.tech.downgrades} · Load Fails: ${totals.tech.loadMs.failed}</span></div>
    <div class="kv">
      <span>Devices: <b>Keys ${totals.tech.devices.keys}</b> · Touch ${totals.tech.devices.touch} · Pad ${totals.tech.devices.pad}</span>
      <span>Maps: <b>Meadow ${totals.maps.meadow}</b> · Vale ${totals.maps.vale} · Shibuya ${totals.maps.shibuya}</span>
      <span>FPS: <b>60+ (${totals.tech.fps.f60})</b> · 30+ (${totals.tech.fps.f30}) · &lt;30 (${totals.tech.fps.low30})</span>
      <span>Load: <b>&lt;2s (${totals.tech.loadMs.under2s})</b> · 2-5s (${totals.tech.loadMs.s2_5}) · 5-10s (${totals.tech.loadMs.s5_10}) · &gt;10s (${totals.tech.loadMs.over10s})</span>
      <span>Grades: <b>High ${totals.tech.grades.high}</b> · Med ${totals.tech.grades.medium} · Low ${totals.tech.grades.low}</span>
      <span>View: <b>3rd ${totals.tech.views.third}</b> · 1st ${totals.tech.views.first}</span>
      <span>Lang: <b>EN ${totals.tech.langs.en}</b> · ZH ${totals.tech.langs.zh} · ES ${totals.tech.langs.es}</span>
    </div>
  </div>
</div>
</body>
</html>`;
}

const projectStats = tryPch(['project', 'view', project]);
const leaderboards = BOSS_LIST.map(([stat, key, name]) => summarizeLeaderboard(stat, key, name));
const { meta, dayDocs, rawKeys } = fetchSharedTelemetry();
const totals = aggregateDays(dayDocs);
const countedPlays = Number(meta?.countedPlays) || totals.funnel.signed.m5;
const fund = fundProgress(countedPlays);

const report = {
  generatedAt: new Date().toISOString(),
  project,
  sandbox,
  rawSharedKeys: rawKeys,
  projectStats: projectStats ? {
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

console.log(`=== Grimoire Showdown Telemetry (${project}, ${sandbox ? 'SANDBOX' : 'LIVE'}) ===`);
console.log(`Patch stats: ${projectStats?.stats?.plays ?? 0} plays, ${projectStats?.stats?.views ?? 0} views, ${projectStats?.stats?.likes ?? 0} likes (release ${projectStats?.latest_release?.version ?? '?'})`);
console.log(`Builders Fund (5m+/day signed-in): ${fund.countedPlays} counted plays | $${fund.earnedUsd} earned | next tier ${fund.nextTierAt} (${fund.remaining} remaining, ${fund.stepPct}%)`);
console.log(`Guest 5m+ plays: ${meta?.guest5m ?? totals.funnel.guest.m5} | Visible 5m+ signed: ${meta?.visibleCountedPlays ?? totals.funnel.signed.vis5m} | Tracked days: ${dayDocs.length} (${rawKeys} shared keys)`);
console.log(`Funnel (signed / guest): ${FUNNEL_STEPS.map(([k, l]) => `${l}=${totals.funnel.signed[k]}/${totals.funnel.guest[k]}`).join(' | ')}`);
console.log(`Leaderboards: ${leaderboards.map((b) => `${b.bossKey}:${b.totalWinners}(med ${fmtClock(b.medianTimeSec)})`).join('  ')}`);
console.log(`Wrote JSON: ${jsonPath}`);
console.log(`Wrote HTML: ${htmlPath}`);
