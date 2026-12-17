// Supply the untouched dist folder as argv[2]. Serve the candidate on 5608.
// One browser at a time, alternating builds. The paired page tests use identical controls.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const base = process.argv[2];
assert(fs.existsSync(base + '/index.html'));
const server = spawn(process.execPath, ['tools/serve.mjs', base, '5612'], {
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'inherit'],
});
async function run(script, label, env) {
  const f = fs.openSync('../rift/' + label + '.log', 'w');
  try {
    const child = spawn(process.execPath, ['tools/' + script + '.mjs', label], {
      windowsHide: true,
      env: { ...process.env, ...env },
      stdio: ['ignore', f, f],
    });
    const [code] = await once(child, 'exit');
    assert.equal(code, 0, label);
  } finally {
    fs.closeSync(f);
  }
}
try {
  await Promise.race([
    once(server.stdout, 'data'),
    once(server, 'exit').then(() => {
      throw Error('reference port unavailable');
    }),
  ]);
  if (process.argv.includes('--verify')) await run('rift-verify', 'geometry', { OLD_PORT: '5612' });
  else
    for (const [arm, grade] of [
      ['ref', 'high'],
      ['new', 'high'],
      ['new', 'low'],
      ['ref', 'low'],
    ]) {
      const label = (process.env.LABEL || '') + arm + 'Pair' + grade;
      await run('rift-bench', label, {
        PORT: arm === 'ref' ? '5612' : '5608',
        WIDTH: '1920',
        RUNS: process.env.RUNS || '1',
        CPU: grade === 'low' ? '4' : '1',
        OPTS: '&q=' + grade,
      });
      console.log(label);
    }
} finally {
  server.kill();
}
