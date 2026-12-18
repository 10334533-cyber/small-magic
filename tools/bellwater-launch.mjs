// Opens the built version of Bellwater Sandbox locally. No dependencies beyond Node 18+.
// --check validates a running game. --self-test starts and checks an isolated server.
// Neither test opens a window, changes the installation or starts a background service.
import { localServer } from './serve.mjs';
import { readFileSync, statSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const classic = process.argv.includes('--meadow');
const check = process.argv.includes('--check');
const test = process.argv.includes('--self-test');
const host = '127.0.0.1';
const port = 5567;
const base = p => 'http://' + host + ':' + p + '/';
let listener;
async function running(p, html) {
  let r;
  try {
    r = await fetch(base(p), {signal: AbortSignal.timeout(2500), redirect:'error'});
  } catch(e) {
    if(e.cause?.code==='ECONNREFUSED') return false;
    throw e;
  }
  if(!r.ok || (await r.text()) !== html) {
    throw Error('Another service or a different build is listening on port ' + p + '.');
  }
  return true;
}
async function main() {
  const html = readFileSync(join(root,'index.html'),'utf8');
  const main = html.match(/src="\.\/(assets\/index-[A-Za-z0-9_-]+\.js)"/)?.[1];
  if(!main) throw Error('This build has no game entry point.');
  const files = [main,'people/wizard.glb','audio/manifest.json','ui/shield.webp','vale/title.webp','vale/map.webp','vale/meadow.webp','ui/rift.webp','ui/purple.webp','music/agnus-dei-x.ogg'];
  for (const f of files) if (!statSync(join(root,f)).size) throw Error('Missing ' + f);
  let p=port;
  if(test || !(await running(p,html))) {
    if (check) throw Error('The game is currently stopped.');
    listener = localServer();
    listener.listen(test ? 0 : port, host);
    await once(listener, 'listening');
    p = listener.address().port;
    if(!await running(p,html)) throw Error('Could not start the game.');
  }
  const url = base(p) + (classic ? '?sandbox&map=meadow' : '?sandbox');
  if(test || check) {
    for(const f of files) {
      const r = await fetch(base(p)+f, {method:'HEAD', signal:AbortSignal.timeout(5000), redirect:'error'});
      if(!r.ok) throw Error('Could not serve ' + f);
    }
    console.log('OK ' + main + ' on ' + base(p));
    listener?.close();
    return;
  }
  console.log('Small Magic - ' + (classic ? 'Classic Meadow' : 'Bellwater Sandbox') + '\n' + url);
  if(listener) console.log('Keep this window open while playing. Press Ctrl+C here when finished.');
  const opened=spawn('explorer.exe', [url], {windowsHide:true, detached:true, stdio:'ignore'});
  await once(opened,'spawn');
  opened.unref();
}
main().catch(e=>{
  console.error('Could not open Bellwater Sandbox. ' + e.message);
  listener?.close();
  process.exitCode=1;
});
