// Local sandbox for a host and up to three guests. Build dist first, then on the host run
// node tools/friends-server.mjs --host=192.168.1.219 --port=5631
// Add --phone for local guest 1 frame and connection samples on stdout.
// Without --host this serves loopback only. Use the host URL yourself, share
// one distinct guest URL per friend on a trusted LAN, and stop with Ctrl+C.
// HTTP is unencrypted. Restarting invalidates all URLs. No pairing state on disk.
import { randomBytes } from 'node:crypto';
import { createReadStream, readFileSync, realpathSync, statSync } from 'node:fs';
import { phonePage, phoneReceiver } from './friends-phone.mjs';
import { createServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { networkInterfaces } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createGzip } from 'node:zlib';

const dist = fileURLToPath(new URL('../dist', import.meta.url));
const type = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary', '.fbx': 'application/octet-stream', '.wasm': 'application/wasm',
  '.ogg': 'audio/ogg', '.mp4': 'video/mp4',
};
const directories = /^(?:assets|audio|book|boss|duel-spells|music|people|sfx|ui|vale|voice)\//;
const options = {
  sandbox: [''], nopad: [''], nosound: [''], touch: ['0', '1'], q: ['performance', 'low', 'medium', 'high'],
};

function validPage(query, role) {
  const params = new URLSearchParams(query);
  if (!params.has('sandbox') || params.get('friends') !== role) return false;
  for (const [key, value] of params) {
    if (params.getAll(key).length > 1) return false;
    if (key === 'friends') continue;
    if (!Object.hasOwn(options, key) || !options[key].includes(value)) return false;
  }
  return true;
}

// Resolve beneath the built game only. Directory names, files and extensions
// use the build's ASCII spelling, with no decoding, aliases or arbitrary HTML.
function serveFile(req, res, key, probe = false) {
  const fail = code => res.writeHead(code).end();
  const ext = extname(key);
  if (key !== 'index.html' && (!directories.test(key) || !type[ext] || ext === '.html' ||
      (ext === '.js' && !key.startsWith('assets/')) ||
      key.split('/').some(part => !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*$/.test(part) || part.endsWith('.')))) return fail(404);
  let path, size;
  try {
    path = join(dist, key);
    if (realpathSync(path) !== path || !path.startsWith(dist + sep)) return fail(404);
    const file = statSync(path);
    if (!file.isFile()) return fail(404);
    size = file.size;
  } catch { return fail(404); }

  res.setHeader('Content-Type', type[ext]);
  if (probe && key === 'index.html') {
    const html = Buffer.from(phonePage(readFileSync(path, 'utf8')));
    res.setHeader('Content-Length', html.length);
    return res.end(req.method === 'HEAD' ? undefined : html);
  }
  res.setHeader('Accept-Ranges', 'bytes');
  let start = 0, end = size - 1;
  if (req.headers.range) {
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    const invalid = () => res.writeHead(416, { 'Content-Range': 'bytes */' + size }).end();
    if (!r || !(r[1] || r[2])) return invalid();
    if (!r[1]) start = Math.max(0, size - Number(r[2]));
    else {
      start = Number(r[1]);
      if (r[2]) end = Math.min(end, Number(r[2]));
    }
    if (start > end) return invalid();
    res.statusCode = 206;
    res.setHeader('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  }
  const gzip = !req.headers.range && size > 2048 && /\.(?:js|css|html|json|glb)$/.test(key) &&
    /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
  if (gzip) res.setHeader('Content-Encoding', 'gzip');
  else res.setHeader('Content-Length', end - start + 1);
  if (req.method === 'HEAD' || !size) return res.end();
  const stream = createReadStream(path, { start, end });
  pipeline(stream, ...(gzip ? [createGzip({ level: 3 })] : []), res, () => {});
}

function localFilter(host) {
  if (host === '127.0.0.1') return ip => ip === host;
  const nic = Object.values(networkInterfaces()).flat().find(n => n.address === host && n.family === 'IPv4');
  if (!nic || !/^(?:192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(host)) {
    throw Error('Choose a private IPv4 address assigned to this computer or 127.0.0.1');
  }
  // Limit to the interface subnet and at most the local /24.
  const prefix = host.slice(0, host.lastIndexOf('.') + 1);
  const mask = Number(nic.netmask.split('.')[3]);
  return ip => ip?.startsWith(prefix) && (Number(ip.split('.')[3]) & mask) === (Number(host.split('.')[3]) & mask);
}

export function friendsServer(host = '127.0.0.1', { phone = false, onPhone = s => console.log('phone ' + JSON.stringify(s)) } = {}) {
  const receivePhone = phone && phoneReceiver(onPhone);
  const local = localFilter(host);
  const keys = Array.from({ length: 4 }, () => '/' + randomBytes(24).toString('base64url') + '/');
  const role = i => i === 0 ? 'host' : 'guest';
  const paths = keys.map((key, i) => key + '?sandbox&friends=' + role(i));
  // Each shortcut redirects to one fixed guest seat. Host has no shortcut.
  const shorts = keys.map((_, i) => i ? '/' + randomBytes(8).toString('hex') : null);
  const peers = new Map();
  const address = () => host + ':' + server.address().port;
  const origin = () => 'http://' + address();
  function identify(req, upgrade = false) {
    if (!local(req.socket.remoteAddress) || req.headersDistinct.host?.length !== 1 || req.headers.host !== address()) return -1;
    if ((upgrade || req.headers.origin !== undefined) && req.headers.origin !== origin()) return -1;
    return keys.findIndex(key => req.url.startsWith(key));
  }

  const server = createServer({ requestTimeout: 15000, headersTimeout: 10000 }, (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; " +
      "style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' data: blob:; " +
      "connect-src 'self' blob: data: ws://" + address() + "; base-uri 'none'; frame-ancestors 'none'; form-action 'none'; object-src 'none'");
    const short = shorts.indexOf(req.url);
    if (req.method === 'GET' && short > 0 && local(req.socket.remoteAddress) &&
        req.headersDistinct.host?.length === 1 && req.headers.host === address() &&
        (!req.headers.origin || req.headers.origin === origin())) {
      return res.writeHead(302, { Location: paths[short] }).end();
    }
    const seat = identify(req);
    if (seat < 0) return res.writeHead(403).end();
    const target = req.url.slice(keys[seat].length);
    if (receivePhone && seat === 1 && req.method === 'POST' && target === 'phone-report' && req.headers.origin === origin())
      return receivePhone(req, res);
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    if (target.startsWith('?') && validPage(target, role(seat))) return serveFile(req, res, 'index.html', phone && seat === 1);
    if (!directories.test(target)) return res.writeHead(404).end();
    serveFile(req, res, target.split('?')[0]);
  });
  server.maxConnections = 48;
  const ws = new WebSocketServer({ noServer: true, clientTracking: false, perMessageDeflate: false,
    maxPayload: 256 * 1024 + 4096 + 1, maxFragments: 128, maxBufferedChunks: 1024 });
  function announce() {
    const players = Array.from(peers.keys()).sort().map(seat => ({ seat, name: seat ? 'Friend ' + seat : 'Host' }));
    const invite = paths.find((_, i) => i > 0 && !peers.has(i));
    for (const [seat, peer] of peers) {
      if (peer.readyState === WebSocket.OPEN) peer.send(JSON.stringify({
        seat, players, ...(seat === 0 && invite ? { invite } : {}),
      }));
    }
  }

  server.on('upgrade', (req, socket, head) => {
    const seat = identify(req, true);
    const reject = status => {
      socket.on('error', () => socket.destroy());
      socket.setTimeout(1500, () => socket.destroy());
      socket.end('HTTP/1.1 ' + status + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    };
    if (seat < 0 || req.url !== keys[seat] + 'link' || req.headers['sec-websocket-protocol']) return reject('403 Forbidden');
    if (peers.has(seat)) return reject('409 Conflict');
    ws.handleUpgrade(req, socket, head, peer => {
      peers.set(seat, peer);
      peer.alive = true;
      peer.on('pong', () => { peer.alive = true; });
      peer.on('error', () => peer.terminate());
      peer.on('close', () => {
        if (peers.get(seat) !== peer) return;
        peers.delete(seat);
        announce();
        console.log('seat ' + seat + ' left');
      });
      let from = Date.now(), count = 0, bytes = 0;
      peer.on('message', (data, binary) => {
        if (peer.readyState !== WebSocket.OPEN) return;
        if (!binary || data.length < 3) return peer.terminate();
        const now = Date.now();
        if (now - from >= 1000) { from = now; count = bytes = 0; }
        bytes += data.length;
        if (++count > 240 || bytes > 10 * 1024 * 1024) return peer.terminate();
        // The first byte names a destination (255 broadcasts). Replace it
        // with the authenticated seat so nobody can choose their own sender.
        const to = data[0];
        if (!peers.has(0) || (to !== 255 && to >= keys.length)) return;
        data[0] = seat;
        for (const [i, recipient] of peers) {
          if (i === seat || (to !== 255 && to !== i) || recipient.readyState !== WebSocket.OPEN) continue;
          // A lagging recipient must resync without interrupting other seats.
          if (recipient.bufferedAmount + data.length > 4 * 1024 * 1024) recipient.terminate();
          else recipient.send(data, { binary: true });
        }
      });
      console.log('seat ' + seat + ' joined');
      announce();
    });
  });

  const beat = setInterval(() => {
    for (const peer of peers.values()) {
      if (!peer.alive) peer.terminate();
      else { peer.alive = false; peer.ping(); }
    }
  }, 12000);
  beat.unref();
  server.once('close', () => { clearInterval(beat); ws.close(); });
  return {
    server,
    links: () => ({
      host: origin() + paths[0], guest: origin() + paths[1], laptop: origin() + shorts[1],
      ...(phone ? { phone: origin() + shorts[1] } : {}),
      third: origin() + paths[2], thirdShort: origin() + shorts[2],
      fourth: origin() + paths[3], fourthShort: origin() + shorts[3],
    }),
    close() {
      for (const peer of peers.values()) peer.terminate();
      server.close();
      server.closeAllConnections();
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({ options: {
    host: { type: 'string', default: '127.0.0.1' }, port: { type: 'string', default: '5631' },
    phone: { type: 'boolean', default: false },
  } });
  const port = Number(values.port);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Use a port between 1024 and 65535');
  if (!statSync(join(dist, 'index.html'), { throwIfNoEntry: false })?.isFile()) throw Error('Build dist before serving.');
  const room = friendsServer(values.host, { phone: values.phone });
  room.server.listen(port, values.host, () => {
    console.log(JSON.stringify(room.links()));
    setTimeout(() => room.close(), 8 * 3600 * 1000).unref();
  });
  process.once('SIGINT', () => room.close());
  process.once('SIGTERM', () => room.close());
}
