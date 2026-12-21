// Import only from the isolated, temporary playtest server, after its host,
// origin and subnet checks. A Home Screen app can have a separate cookie jar.
// Its public metadata never includes a join token or any licensed game files.
import { readFileSync } from 'node:fs';

const manifest = readFileSync(new URL('./mobile-preview/mobile.webmanifest', import.meta.url));
const files = new Map([['/mobile.webmanifest', ['application/manifest+json', manifest]]]);
for (const file of ['icon-192.png', 'icon-512.png', 'apple-touch-icon.png']) {
  files.set('/mobile/' + file, ['image/png', readFileSync(new URL('./mobile-preview/' + file, import.meta.url))]);
}

const reconnect = Buffer.from(`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#100c22"><title>Small Magic</title>
<style>
body{background:radial-gradient(circle at 50% 0,#2a1b42,#100c22 64%);margin:0;color:#fff1cd;font:18px/1.45 Georgia,serif;text-align:center;min-height:100dvh;display:grid;place-items:center}
main{max-width:25em;padding:1.5em}img{width:72px;height:72px;border-radius:18px}h1{font:italic 2em Georgia,serif;color:#ffdf95;margin:.4em 0}p{margin:.65em 0}
</style></head><body><main>
<img alt="" src="/mobile/apple-touch-icon.png"><h1>Return to Bellwater</h1>
<p>This playtest needs a fresh invitation.</p>
<p>Connect to the PC’s network and scan the latest playtest QR code. If this shortcut still won’t open the game, play in the browser from that link.</p>
</main></body></html>`);

// Return true only when a complete response was sent. The caller must still
// enforce the ordinary session gate on every other path, including '/'.
export function serveMobileLauncher(req, res, hasCookie) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return false;
  const file = files.get(req.url);
  let status = 200, type, body;
  if (file) {
    [type, body] = file;
  } else {
    if (hasCookie || !req.url.startsWith('/?') || new URLSearchParams(req.url.slice(2)).get('app') !== '1') return false;
    status = 403;
    type = 'text/html; charset=utf-8';
    body = reconnect;
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");
  }
  res.writeHead(status, {
    'Content-Type': type,
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(req.method === 'HEAD' ? undefined : body);
  return true;
}
