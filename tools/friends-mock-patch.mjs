// In-process Patch Rooms substitute for the browser harness. No public room,
// account, invite or stats calls. A browser reload keeps the page's identity.
import { setTimeout as sleep } from 'node:timers/promises';

// Serialized by page.addInitScript. Keep everything it calls in this scope.
export function installSdk(player, inviteLink) {
  const call = (type, args = {}) => window.__smRoomCall({ type, ...args });
  const fail = code => Object.assign(new Error(code), { code });
  let current;
  async function open(type, options) {
    // HTTP over a private LAN lacks crypto.randomUUID in some browsers.
    const token = crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join('-');
    const data = await call(type, { options, token });
    if (data.error) throw fail(data.error);
    const listeners = new Map();
    let status = 'connected';
    const emit = (event, ...args) => {
      for (const cb of listeners.get(event) ?? []) cb(...args);
    };
    const send = (kind, payload) => {
      if (status === 'closed') throw fail('room_closed');
      if (status !== 'connected') return false;
      void call(kind, { token, ...payload }).catch(() => {});
      return true;
    };
    const room = {
      get me() { return data.players.find(p => p.id === player.id); },
      get players() { return data.players.slice(); },
      get data() { return data.data; },
      get code() { return data.code; },
      get host() { return data.host; },
      get isHost() { return data.host === player.id; },
      get status() { return status; },
      get max() { return data.max; },
      get keep() { return data.keep; },
      now: () => Date.now(),
      on(event, callback) {
        if (!listeners.has(event)) listeners.set(event, new Set());
        listeners.get(event).add(callback);
        return () => room.off(event, callback);
      },
      off(event, callback) { listeners.get(event)?.delete(callback); },
      send(message, { to = null } = {}) {
        const json = JSON.stringify({ t: 'send', d: message, to });
        if (json.length > 16384) throw fail('too_big');
        send('send', { json });
      },
      stream(bytes) {
        const raw = ArrayBuffer.isView(bytes)
          ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength) : new Uint8Array(bytes);
        if (!raw.byteLength || raw.byteLength > 1024) throw fail('too_big');
        return send('stream', { encoded: btoa(String.fromCharCode(...raw)) });
      },
      // A failed direct link leaves Duel traffic on its room relay fallback.
      async link() { throw fail('link_failed'); },
      setMyData(value) {
        data.players = data.players.map(p => p.id === player.id ? { ...p, data:value } : p);
        send('setMyData', { value });
      },
      setListed(value) {
        if (!room.isHost) throw fail('not_host');
        send('setListed', { value: !!value });
      },
      setData(value) {
        if (!room.isHost) throw fail('not_host');
        if (JSON.stringify(value).length > 16384 - 256) throw fail('too_big');
        data.data = value;
        send('setData', { value });
      },
      async invite() {
        if (inviteLink) return inviteLink(room.code, () => call('invite', { token }));
        await call('invite', { token });
        return { link: 'https://example.invalid/?room=' + room.code, copied: true };
      },
      leave() {
        if (status === 'closed') return;
        send('leave');
        status = 'closed';
        emit('close', { code: 'left', message: 'You left the room.' });
      },
    };
    current = { room, token, receive(event, args) {
      if (status === 'closed') return;
      const value = args[0];
      if (event === 'status') {
        status = value;
        if (args[1]) Object.assign(data, args[1]);
        args.length = 1;
      } else if (event === 'close') status = 'closed';
      else if (event === 'stream') args[0] = Uint8Array.from(atob(value), c => c.charCodeAt(0));
      else if (event === 'data') data.data = value;
      else if (event === 'host') data.host = value;
      else if (event === 'leave') data.players = data.players.filter(p => p.id !== value.id);
      else if (event === 'join' || event === 'player') {
        const i = data.players.findIndex(p => p.id === value.id);
        if (i < 0) data.players.push(value);
        else data.players[i] = value;
      }
      emit(event, ...args);
    } };
    return room;
  }
  window.__smRoomReceive = ({ token, event, args }) => {
    if (current?.token === token) current.receive(event, args);
  };
  window.patch = Object.assign(new EventTarget(), {
    player: player.guest ? null : player, getPlayer: async () => player.guest ? null : player, getLaunch: async () => ({ room: await call('launch') }),
    rooms: { create: options => open('create', options), join: code => open('join', { code }) },
    stats: async () => ({}), shared: { get: async () => null },
    leaderboard: async () => ({ entries: [], me: null }),
    track: (name, props) => (window.__smEvents ??= []).push({ name, props }),
  });
  window.addEventListener('pagehide', () => current?.room.leave());
}

export function mockPatch({ latency = 0, drop = 0 } = {}) {
  const rooms = new Map(), clients = new Map();
  const stats = { sent: 0, streams: 0, dropped: 0, maxBytes: 0, maxStream: 0, invites: 0, errors: [] };
  let sequence = 0;
  const codeFor = n => 'ROOM' + String.fromCharCode(65 + Math.floor(n / 26), 65 + n % 26);
  function snapshot(r) {
    return { code: r.code, max: r.max, keep: r.keep, host: r.host, data: r.data, players: r.players };
  }
  function deliver(c, event, ...args) {
    const { page, token } = c;
    const payload = { token, event, args };
    if (c.deliver) return c.deliver(payload);
    // Each binding call returns immediately. A slow recipient must not stall a
    // sender's main thread. Keep queued deliveries ordered across frame turns.
    const fire = () => {
      if (c.token !== token || page.isClosed()) return;
      c.queue = c.queue.then(() => page.evaluate(p => window.__smRoomReceive(p), payload)).catch(e => {
        if (!page.isClosed() && !/context was destroyed|closed|navigation|__smRoomReceive is not a function/i.test(e.message))
          stats.errors.push(e.message.slice(0, 180));
      });
    };
    if (latency) setTimeout(fire, latency);
    else fire();
  }
  function broadcast(r, exclude, event, ...args) {
    for (const c of r.members.values()) {
      if (c !== exclude && c.user.connected) deliver(c, event, ...args);
    }
  }
  function migrate(r) {
    if (r.members.get(r.host)?.user.connected) return;
    const host = r.players.find(p => p.connected)?.id;
    if (host && host !== r.host) {
      r.host = host;
      broadcast(r, null, 'host', host);
    }
  }
  function remove(c) {
    const r = c.room;
    if (!r) return;
    r.members.delete(c.user.id);
    c.room = null;
    broadcast(r, null, 'leave', c.user);
    migrate(r);
    if (!r.members.size) rooms.delete(r.code);
  }
  function request(c, { type, token, options, json, encoded, value }) {
    if (type === 'launch') return c.launch;
    if (type === 'create' || type === 'join') {
      remove(c);
      const code = type === 'create' ? codeFor(sequence++) : options.code.toUpperCase();
      if (type === 'create') {
        rooms.set(code, {
          code, host: c.user.id, members: new Map(), data: options.data ?? null,
          max: options.max ?? 2, keep: options.keep ?? 0, mode: options.mode, listed: options.listed,
          get players() { return [...this.members.values()].map(m => m.user); },
        });
      }
      const r = rooms.get(code);
      if (!r) return { error: 'room_not_found' };
      if (r.members.size >= r.max) return { error: 'room_full' };
      c.room = r;
      c.token = token;
      const at = Date.now();
      c.reliable = { tokens: 60, rate: 30, at };
      c.fast = { tokens: 240, rate: 120, at };
      c.user = { ...c.user, connected: true };
      r.members.set(c.user.id, c);
      broadcast(r, c, 'join', c.user);
      return snapshot(r);
    }
    const r = c.room;
    if (!r || token !== c.token) return;
    if (type === 'leave') { remove(c); return; }
    if (type === 'invite') { stats.invites++; return; }
    if (!c.user.connected) return;
    // The room and its stream use separate buckets, each with two
    // seconds of burst allowance as in the Patch game host.
    const now = Date.now(), lane = type === 'stream' ? c.fast : c.reliable;
    lane.tokens = Math.min(lane.rate * 2, lane.tokens + (now - lane.at) * lane.rate / 1000);
    lane.at = now;
    if (lane.tokens < 1) {
      stats.errors.push('too_fast');
      deliver(c, 'error', { code: 'too_fast' });
      return;
    }
    lane.tokens--;
    if (type === 'setData') {
      if (r.host === c.user.id) { r.data = value; broadcast(r, null, 'data', value); }
      return;
    }
    if (type === 'setMyData') {
      c.user = { ...c.user, data:value };
      broadcast(r, c, 'player', c.user);
      return;
    }
    if (type === 'setListed') {
      if (r.host === c.user.id) r.listed = value;
      return;
    }
    if (type === 'send') {
      stats.sent++;
      stats.maxBytes = Math.max(stats.maxBytes, Buffer.byteLength(json));
      const { d, to } = JSON.parse(json);
      if (to == null) broadcast(r, c, 'message', d, c.user.id, now);
      else {
        const target = r.members.get(to);
        if (target?.user.connected && target !== c) deliver(target, 'message', d, c.user.id, now);
      }
    } else if (type === 'stream') {
      stats.streams++;
      stats.maxStream = Math.max(stats.maxStream, Buffer.byteLength(encoded, 'base64'));
      c.fraction += drop;
      if (c.fraction >= 1) { c.fraction -= 1; stats.dropped++; return; }
      broadcast(r, c, 'stream', encoded, c.user.id);
    }
  }

  async function install(page, { name, launch = null, picture = null, guest = false }) {
    const id = 'qa-' + (clients.size + 1);
    const identity = { id, handle: guest ? null : 'wizard' + (clients.size + 1), name, guest };
    const player = { ...identity, picture };
    const c = { page, launch, queue: Promise.resolve(), fraction: 0, user: { ...identity, connected: true } };
    clients.set(page, c);
    page.on('close', () => remove(c));
    await page.exposeBinding('__smRoomCall', (_, args) => request(c, args));
    await page.addInitScript(installSdk, player);
  }
  async function setConnected(page, connected) {
    const c = clients.get(page), r = c.room;
    if (!r || c.user.connected === connected) return;
    c.user = { ...c.user, connected };
    deliver(c, 'status', connected ? 'connected' : 'reconnecting', snapshot(r));
    broadcast(r, c, 'player', c.user);
    migrate(r);
    if (latency) await sleep(latency + 1);
    await c.queue;
  }
  return {
    rooms, stats, install,
    // Same room rules as the browser checks for real devices on a trusted LAN.
    attach(player, deliver) {
      const c = { user: { ...player, connected:true }, fraction:0, deliver };
      return { call: args => request(c, args), close: () => remove(c) };
    },
    launch(page, code) { clients.get(page).launch = code; },
    disconnect: page => setConnected(page, false),
    reconnect: page => setConnected(page, true),
    leave(page) {
      const c = clients.get(page);
      if (c.room) deliver(c, 'close', { code: 'left', message: 'You left the room.' });
      remove(c);
    },
  };
}
