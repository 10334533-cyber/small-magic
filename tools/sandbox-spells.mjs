// Local, silent full-sandbox cast/recovery checks. Run against a build you serve yourself.
//   node tools/sandbox-spells.mjs --url http://127.0.0.1:5550/ --group new --tier low
//   node tools/sandbox-spells.mjs --spells cleave,rift --gpu degraded --shots shots/test
//   node tools/sandbox-spells.mjs --list
//
// One temporary browser, one page, one cast at a time. No production input or
// damage shortcuts. Capture mode advances by lab.step; a real render per step
// makes a full run expensive. --rate caps submissions, it is NOT a benchmark.
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium } from 'playwright-core';
import { guard } from './no-pointer-lock.mjs';
import { makeSpellLab } from './sandbox-spells-lab.mjs';

// Explicit sandbox order. An addition or reorder should make this test fail,
// not silently start casting something else. Ward and Colossus are gated out.
const book = [
  'fire', 'frost', 'wind', 'growth', 'explosion', 'singularity', 'tornado', 'time',
  'cleave', 'gather', 'zenith', 'doom', 'domain', 'gaze', 'smite', 'constellation',
  'earth', 'vermilion', 'nadir', 'lodestar', 'chains', 'red', 'purple', 'rift',
];
const groups = {
  elements: ['fire', 'frost', 'wind', 'growth', 'time'],
  duel: ['constellation', 'vermilion', 'earth', 'chains', 'cleave'],
  force: ['singularity', 'tornado', 'gaze', 'smite', 'explosion'],
  sky: ['zenith', 'nadir', 'gather', 'domain', 'doom'],
  new: ['lodestar', 'red', 'purple', 'rift'],
};
const all = Object.values(groups).flat();
if (all.length !== 24 || !book.every(k => all.includes(k))) throw Error('Invalid coverage partition');

const { values: args } = parseArgs({ options: {
  ...Object.fromEntries(['url', 'tier', 'gpu', 'group', 'spells', 'shots', 'report', 'size', 'fps', 'rate', 'timeout'].map(k => [k, { type: 'string' }])),
  list: { type: 'boolean' }, help: { type: 'boolean' }, 'fail-fast': { type: 'boolean' }, interrupt: { type: 'boolean' }, rewind: { type: 'boolean' },
} });
if (args.help || args.list) {
  if (args.help) console.log(`node tools/sandbox-spells.mjs [options]
  --url HTTP_LOOPBACK_ROOT       default http://127.0.0.1:5550/
  --tier low|medium|high         fixed quality, default low
  --gpu normal|degraded          require WebGPU physics or exercise missing-WebGPU fallback
  --group GROUP[,GROUP...]       default all. Alternatively --spells KEY[,KEY...]
  --size WIDTHxHEIGHT            default 896x504, maximum 1920x1080
  --fps 20|30|60                 simulated steps/sec, default 30
  --rate 1..60                   real-time submission cap, default 30
  --timeout SECONDS              per boot, cast or recovery, default 180
  --shots DIR                    JPEG of each active effect and its reset
  --report FILE                  also save JSON report locally
  --interrupt                    also reset an in-flight Explosion before casting it again
  --rewind                       test Time after Cleave, Explosion, Purple, Rift, Zenith, Nadir and Smite
  --fail-fast                    quit after first failed case
  --list                         print the five groups and exit
Sandbox keys include domain (Shrine), smite (Zeus's Spear), lodestar (Blue).`);
  console.log(JSON.stringify(groups, null, 2));
  process.exit(0);
}
function check(test, why) { if (!test) throw Error(why); }
function split(value, valid, what) {
  const list = value.split(',').map(k => k.trim().toLowerCase());
  for (const k of list) check(valid.includes(k), 'Unknown ' + what + ' "' + k + '". See --list');
  check(new Set(list).size === list.length, 'Duplicate ' + what);
  return list;
}
const tier = args.tier ?? 'low', gpu = args.gpu ?? 'normal';
const fps = Number(args.fps ?? 30), rate = Number(args.rate ?? 30), timeout = Number(args.timeout ?? 180) * 1000;
const url = new URL(args.url ?? 'http://127.0.0.1:5550/');
check(url.protocol === 'http:' && ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash, 'Use a local HTTP root without credentials, query or fragment');
url.search = '?sandbox&capture&nopad&nosound&nomusic&q=' + encodeURIComponent(tier);
check(['low', 'medium', 'high'].includes(tier), 'Invalid tier');
check(['normal', 'degraded'].includes(gpu), 'Invalid GPU mode');
check([20, 30, 60].includes(fps) && Number.isInteger(rate) && rate >= 1 && rate <= 60, 'Invalid fps/rate');
check(Number.isFinite(timeout) && timeout >= 5000 && timeout <= 3600000, 'Invalid timeout');
check(!(args.group != null && args.spells != null), 'Specify --group or --spells');
const selected = args.spells != null ? split(args.spells, book, 'spell') :
  args.group == null || args.group === 'all' ? all : split(args.group, Object.keys(groups), 'group').flatMap(k => groups[k]);
const interrupt = args.interrupt ?? false;
check(!interrupt || selected.includes('explosion'), '--interrupt requires explosion in the selected spells');
const size = /^(\d+)x(\d+)$/.exec(args.size ?? '896x504');
const width = Number(size?.[1]), height = Number(size?.[2]);
check(width >= 480 && width <= 1920 && height >= 270 && height <= 1080, 'Invalid capture size');
for (const out of [args.shots, args.report]) {
  if (out != null) check(out.trim() && !/^[\\/]{2}|^[a-z]+:\/\//i.test(out), 'Use local output paths');
}
if (args.report) check(/\.json$/i.test(args.report), '--report needs a .json filename');
if (args.shots) await mkdir(args.shots, { recursive: true });
if (args.report) await mkdir(dirname(args.report), { recursive: true });

guard(chromium);
const run = {
  started: new Date().toISOString(), url: url.href, gpu, tier, width, height, fps, rate, interrupt, selected,
  cases: [], errors: [], warnings: [],
};
const once = (list, message) => {
  const msg = message.slice(0, 650);
  if (!list.includes(msg) && list.length < 80) list.push(msg);
};
let browser, page, current = 'boot';
const error = text => once(run.errors, current + ': ' + text);
const delayLimit = async (promise, name) => {
  let timer;
  const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(Error(name + ' timed out')), timeout); });
  try { return await Promise.race([promise, limit]); } finally { clearTimeout(timer); }
};
async function shot(key, stage) {
  if (!args.shots) return;
  const path = join(args.shots, [tier, gpu, key, stage].join('-') + '.jpg');
  await page.screenshot({ path, type: 'jpeg', quality: 87, timeout });
  return path;
}
try {
  browser = await chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    headless: true, timeout,
    args: ['--mute-audio', '--disable-background-networking', '--disable-component-update', '--disable-sync',
      '--disable-breakpad', '--no-first-run', '--ignore-gpu-blocklist', '--enable-gpu', '--enable-unsafe-webgpu',
      ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])],
  });
  const ctx = await browser.newContext({ viewport: { width, height }, serviceWorkers: 'block' });
  await ctx.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === url.origin || u.protocol === 'data:') return route.continue();
    error('Blocked request outside the local game origin: ' + u.origin);
    return route.abort('blockedbyclient');
  });
  await ctx.routeWebSocket('**/*', socket => {
    error('Unexpected socket: ' + new URL(socket.url()).origin);
    return socket.close();
  });
  if (gpu === 'degraded') await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: undefined, configurable: true });
  });
  page = await ctx.newPage();
  page.on('pageerror', e => error(e.stack || e.message));
  page.on('crash', () => error('Renderer crashed'));
  page.on('response', response => {
    if (response.status() >= 400) error('HTTP ' + response.status() + ' ' + response.url());
  });
  page.on('requestfailed', req => {
    const reason = req.failure()?.errorText ?? 'failed';
    if (reason !== 'net::ERR_ABORTED') error(reason + ' ' + req.url());
  });
  page.on('console', message => {
    const text = message.text();
    if (message.type() === 'error' || /device (?:was )?lost|context lost|uncaptured error|validation error|invalid shader/i.test(text)) error(text);
    else if (message.type() === 'warning') once(run.warnings, text);
  });
  async function boot() {
    await page.goto(url.href, { timeout, waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.lab?.ready || document.body.innerText.includes('Could not start:'), null, { timeout });
    return delayLimit(page.evaluateHandle(makeSpellLab, { book, gpu, tier, fps, rate, interrupt }), 'capture setup');
  }
  let lab = await boot();
  run.scene = await lab.evaluate(api => api.scene);
  console.error('[sandbox]', JSON.stringify(run.scene));
  for (const key of selected) {
    current = key;
    const started = Date.now();
    const result = await delayLimit(lab.evaluate((api, name) => api.cast(name), key), key);
    run.cases.push(result);
    result.activeShot = await shot(key, 'active');
    if (args.rewind && ['cleave', 'explosion', 'purple', 'rift', 'zenith', 'nadir', 'smite'].includes(key)) {
      result.rewind = await delayLimit(lab.evaluate(api => api.rewind()), key + ' rewind');
      result.failures.push(...result.rewind.failures);
      result.rewindShot = await shot(key, 'rewound');
    }
    const restored = await delayLimit(lab.evaluate(api => api.recover()), key + ' reset');
    result.reset = restored.state;
    result.failures.push(...restored.failures);
    result.resetShot = await shot(key, 'reset');
    result.ms = Date.now() - started;
    result.ok = !result.failures.length && !run.errors.some(m => m.startsWith(key + ':'));
    console.error(result.ok ? 'PASS' : 'FAIL', key, result.phases.join('>'), 'damage', JSON.stringify(result.damage), ...result.failures);
    if (args['fail-fast'] && !result.ok) break;
    if (!restored.clean && key !== selected.at(-1)) {
      // Keep the failed reset as a failure. Recreate the scene in the same
      // tab so it cannot spoil the next spell or turn it into a false pass.
      result.reloadAfterFailure = true;
      await lab.dispose();
      lab = await boot();
    }
  }
  await lab.dispose();
} catch (e) {
  error(e.stack || String(e));
} finally {
  if (browser) await browser.close().catch(e => error('Browser close: ' + e.message));
}
run.passed = run.cases.filter(r => r.ok).length;
run.skipped = selected.slice(run.cases.length);
run.ok = !run.errors.length && run.passed === selected.length;
const report = JSON.stringify(run, null, 2) + '\n';
console.log(report.trimEnd());
if (args.report) await writeFile(args.report, report);
if (!run.ok) process.exitCode = 1;
