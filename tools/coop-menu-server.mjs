// Trusted LAN playtest. Starts at the normal title and uses the hosted game
// code for menu, invitations and transport. No live account or score writes.
// node tools/coop-menu-server.mjs --host=192.168.0.10 --port=5636
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { localFilter, serveFile } from './friends-server.mjs';
import { mockPatch, installSdk } from './friends-mock-patch.mjs';

// Runs in the local page only. Guest links follow the title's launch path.
// Regular game navigation and every asset URL stay inside the private path.
function connect(install, player) {
  const base = location.origin + location.pathname;
  const launch = /^#([A-Z2-9]{6})$/i.exec(location.hash)?.[1].toUpperCase() ?? null;
  let socket, next = 0;
  const pending = new Map();
  function start() {
    socket = new WebSocket(base.replace(/^http:/,'ws:') + 'rooms');
    socket.onmessage = event => {
      const msg = JSON.parse(event.data);
      if (msg.event) return window.__smRoomReceive(msg);
      const resolve = pending.get(msg.id);
      pending.delete(msg.id);
      resolve?.(msg.result);
    };
    socket.onclose = () => {
      for (const resolve of pending.values()) resolve({error:'lost'});
      pending.clear();
      if (lastToken) window.__smRoomReceive({token:lastToken, event:'close', args:[{code:'lost'}]});
    };
  }
  let lastToken;
  window.__smRoomCall = async args => {
    if (args.type === 'launch') return launch;
    if (!socket) start();
    const open = args.type === 'create' || args.type === 'join';
    if (open) lastToken = args.token;
    const id = open ? ++next : 0;
    const send = () => socket.send(JSON.stringify({ id, args, player:open ? player : undefined }));
    if (socket.readyState > 1) return {error:'lost'};
    const answer = open && new Promise(resolve => pending.set(id,resolve));
    if (socket.readyState === 0) socket.addEventListener('open', send, { once:true });
    else send();
    return answer;
  };
  install(player, async (code, countInvite) => {
    const link = base + '#' + code;
    void countInvite();
    // A LAN address is usually served over plain HTTP. If the copy fails,
    // the normal in-game fallback shows the link for manual selection.
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        copied = true;
      } else {
        const field = document.createElement('textarea');
        field.value = link;
        field.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
        const previous = document.activeElement;
        document.body.append(field);
        try { field.select(); copied = document.execCommand('copy'); }
        finally { field.remove(); previous?.focus(); }
      }
    } catch {}
    return {link,copied};
  });
  addEventListener('pagehide', () => socket?.close());
}

export function menuServer(host='127.0.0.1', key=randomBytes(8).toString('hex')) {
  if (!/^[a-f0-9]{16}$/.test(key)) throw Error('Invalid playtest path');
  const allowed = localFilter(host), prefix = '/' + key + '/';
  const mock = mockPatch();
  const index = new URL('../dist/index.html', import.meta.url);
  const addr = () => host + ':' + server.address().port;
  const url = () => 'http://' + addr() + prefix;
  function valid(req) {
    return req.method === 'GET' && req.url.startsWith(prefix) && allowed(req.socket.remoteAddress) &&
      req.headers.host === addr() && (!req.headers.origin || req.headers.origin === 'http://' + addr());
  }
  const server = createServer((req,res)=>{
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy','same-origin');
    res.setHeader('X-Frame-Options','DENY');
    if (!valid(req)) return res.writeHead(404).end();
    const asset = req.url.slice(prefix.length).split('?')[0];
    if (asset) return serveFile(req,res,asset);
    // A local rebuild changes the hashed entry point while the server stays up.
    let html;
    try { html = readFileSync(index, 'utf8'); }
    catch { return res.writeHead(503).end('Rebuilding. Refresh in a moment.'); }
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; "+
      "style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob:; media-src 'self' blob: data:; "+
      "connect-src 'self' blob: data: ws://"+addr()+"; base-uri 'none'; frame-ancestors 'none'; object-src 'none'");
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
    const code = new URL(req.url,url()).searchParams.get('coop');
    const name = code==='guest' ? ['Ember','Ash','Fern'].find(n =>
      ![...mock.rooms.values()].some(r=>r.players.some(p=>p.name===n))) ?? 'Guest' : 'Rowan';
    const player = {id:randomBytes(8).toString('hex'),name,handle:name.toLowerCase(),picture:null};
    const script = '<script>('+connect+')('+installSdk+','+JSON.stringify(player)+')</script>';
    res.end(html.replace('<head>',()=>'<head>'+script));
  });
  server.maxConnections=64;
  const ws = new WebSocketServer({noServer:true,maxPayload:96*1024,perMessageDeflate:false});
  let serial=0;
  server.on('upgrade',(req,socket,head)=>{
    if (!valid(req) || !req.headers.origin || req.url!==prefix+'rooms' || ws.clients.size>=16) return socket.destroy();
    ws.handleUpgrade(req,socket,head,peer=>{
      const send = msg => {
        if (peer.readyState !== WebSocket.OPEN) return;
        if (peer.bufferedAmount>2*1024*1024) return peer.terminate();
        peer.send(JSON.stringify(msg));
      };
      let client;
      peer.on('error',()=>peer.terminate());
      peer.on('close',()=>client?.close());
      peer.alive = true;
      peer.on('pong',()=>{peer.alive=true;});
      peer.on('message',raw=>{
        try {
          const { id,args,player } = JSON.parse(raw);
          if (!client) {
            if (!/^[a-f0-9]{16}$/.test(player?.id) || !/^(Rowan|Ember|Ash|Fern|Guest)$/.test(player.name)) return peer.terminate();
            client=mock.attach({id:player.id,name:player.name,handle:player.name.toLowerCase(),picture:null},send);
          }
          if(args.type==='create' && (args.options?.mode!=='boss'||args.options.max!==4)) return send({id,result:{error:'room_not_found'}});
          const result=client.call(args);
          if (id) send({id,result});
          if (['create','join','invite','leave'].includes(args.type)) console.log(++serial,args.type,result?.error??result?.code??'');
        } catch {peer.terminate();}
      });
    });
  });
  const beat=setInterval(()=>{
    for (const peer of ws.clients) {
      if (!peer.alive) {peer.terminate();continue;}
      peer.alive=false;peer.ping();
    }
  },15000);
  beat.unref();
  return {server,url,mock,close(){
    clearInterval(beat);
    for(const peer of ws.clients) peer.terminate();
    ws.close();server.close();server.closeAllConnections();
  }};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {values}=parseArgs({options:{host:{type:'string',default:'127.0.0.1'},port:{type:'string',default:'5636'}}});
  const room=menuServer(values.host,process.env.SM_MENU_PATH);
  room.server.listen(Number(values.port),values.host,()=>{
    console.log(room.url());
    setTimeout(()=>room.close(),8*3600000).unref();
  });
  process.once('SIGINT',room.close);
  process.once('SIGTERM',room.close);
}
