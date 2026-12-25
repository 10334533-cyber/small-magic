// Patch rooms send at most 30 ordered messages per second, 16 KiB each
// including their envelope. Send small actions together and split large
// terrain edits. A full queue tells the world to retain its unsent prefix.
const FRAME = 512 * 1024, BULK = 192 * 1024, QUEUE = 2 * FRAME;
const BATCH = 14000, GAP = 40, LIMIT = 4;
const encoder = new TextEncoder(), decoder = new TextDecoder('utf-8', { fatal: true });
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
const nonce = () => crypto.getRandomValues(new Uint32Array(1))[0] || 1;
const token = n => Number.isSafeInteger(n) && n > 0 && n <= 0xffffffff;
const open = async () => (await import('./entry.js')).openPatchRoom();
const errors = {
  friends_ended: 'The host has left the sandbox.',
  room_not_found: 'This invite has expired.',
  room_full: 'This sandbox is full.',
  friends_version: 'This invite is for a different game mode or version.',
  friends_unavailable: 'Open this Sandbox invite on Patch.',
  joined_again: 'You joined this sandbox in another tab.',
  removed: 'You left the room.',
  lost: 'Connection lost. Open the invite to rejoin.',
  left: 'You left the room.',
  too_fast: 'The connection fell behind. Rejoin the sandbox.',
  too_big: 'The shared world could not be sent. Rejoin the sandbox.',
  missing: 'The host is not responding. Try the invite again.',
};

// A single ordered stream per sender. Only its final piece may deliver an
// edit. This also lets a player joining in the middle ignore a partial edit.
function fragment(json) {
  const pieces = [];
  for (let offset = 0; offset < json.length;) {
    let n = Math.min(BATCH - 96, json.length - offset);
    let part = json.slice(offset, offset + n);
    // Escaping the JSON again can grow a string, e.g. a terrain replay
    // with many object keys. Check the actual wire size.
    while (encoder.encode(JSON.stringify(part)).length > BATCH - 64) {
      n = Math.floor(n * .88);
      part = json.slice(offset, offset + n);
    }
    offset += n;
    pieces.push({ part, index: pieces.length, last: offset === json.length });
  }
  return pieces;
}

function outbox(room, fail) {
  const queue = [];
  let timer, next = 0, retries = 0, size = 0, lastFlush = -Infinity;
  function schedule() {
    if (!timer && queue.length) timer = setTimeout(flush, Math.max(0, Math.ceil(next - performance.now())));
  }
  function flush() {
    timer = null;
    if (!queue.length || room.status !== 'connected') return;
    const { to } = queue[0];
    const items = [];
    let bytes = 0;
    for (const entry of queue) {
      if (entry.to !== to || bytes + entry.size > BATCH || items.length === 128) break;
      bytes += entry.size;
      items.push(entry.item);
    }
    next = performance.now() + GAP;
    try {
      room.send({ bw: 1, items }, to ? { to } : undefined);
      retries = 0;
      queue.splice(0, items.length);
      size -= bytes;
    } catch (e) {
      // A send refused synchronously never reached the room. Preserve the
      // order of subsequent edits by retrying this same prefix first.
      if (e?.code === 'too_big' || ++retries > 3) return fail(e);
      next += 60 * retries;
    }
    schedule();
  }
  return {
    // A phone can freeze timers as soon as the user switches apps. Get
    // the pending pause and cast release onto the socket together. Never
    // drain an entire terrain replay or jump ahead of an earlier edit.
    flush() {
      const now = performance.now();
      if (!queue.length || retries || now - lastFlush < 500) return;
      lastFlush = now;
      clearTimeout(timer);
      flush();
    },
    enqueue(item, to, world = false) {
      if (world && size >= BULK) return false;
      const json = JSON.stringify(item), n = encoder.encode(json).length + 1;
      if (n > FRAME || size + n > QUEUE) return false;
      // Take ownership now. Some controllers reuse mutable arrays next tick.
      if (n <= BATCH) {
        queue.push({ item: JSON.parse(json), size: n, to });
        size += n;
      } else {
        for (const piece of fragment(json)) {
          const bytes = encoder.encode(JSON.stringify(piece)).length + 1;
          queue.push({ item: piece, size: bytes, to });
          size += bytes;
        }
      }
      schedule();
      return true;
    },
    drop(id) {
      // A partially transferred replay belongs to that login only. Preserve
      // broadcasts and the pending replays for everyone else.
      for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].to !== id) continue;
        size -= queue[i].size;
        queue.splice(i, 1);
      }
    },
    clear() {
      clearTimeout(timer);
      timer = null;
      size = retries = queue.length = 0;
    },
  };
}

export function createPatchLink({ onStatus, onMessage, events, openRoom = open, errorMessage }) {
  let room, out, maker, me, host, invite = '', stopped = false;
  let seat = -1, connected = false, paired = false, helloTimer, login, attempts = 0;
  const slots = Array(LIMIT).fill(null), retired = Array(LIMIT);
  const peers = new Map(), pieces = new Map(), handlers = [];
  let control = 0, serial = 0, fast = true;
  const player = id => room.players.find(p => p.id === id);
  const live = id => id && peers.has(id);

  function status(online, reason, ended = false, code) {
    events?.connection(online, ended, code);
    connected = online;
    const players = [];
    if (online) slots.forEach((id, i) => {
      if (!live(id)) return;
      const p = player(id);
      players.push({ seat: i, id, name: (p?.name?.trim() || p?.handle?.trim() || 'Wizard ' + (i + 1)).slice(0, 48) });
    });
    paired = online && players.length >= 2;
    onStatus({ seat, connected, paired, players, reason, ended });
  }
  function close() {
    if (stopped) return;
    stopped = true;
    clearTimeout(helloTimer);
    out?.clear();
    for (const [type, fn] of handlers) room.off(type, fn);
    if (room && room.status !== 'closed') room.leave();
    connected = paired = false;
  }
  function fail(error) {
    if (stopped) return;
    close();
    const reason = errorMessage?.(error?.code) ??
      (host && error?.code === 'lost' ? 'Connection lost. Start a new Sandbox to invite friends again.'
        : errors[error?.code] || 'Could not connect to this sandbox.');
    status(false, reason, true, error?.code);
  }
  function listen(type, fn) {
    handlers.push([type, fn]);
    room.on(type, fn);
  }

  // The creator always runs the world. Patch's lobby host can move to
  // another tab while the creator is hidden, and has no authority here.
  function announce(to) {
    const roster = slots.map(id => live(id) ? [id, peers.get(id).login] : null);
    if (!out.enqueue({ roster }, to)) return fail({ code: 'too_fast' });
    if (!to) status(true);
  }
  function hello() {
    if (stopped || !connected || peers.has(me)) return;
    // Give a host sharing the invite in another app a minute to return.
    // A definitive leave or SDK close still ends the wait immediately.
    if (++attempts > 18) return fail({ code: 'missing' });
    out.enqueue({ hello: login }, maker);
    helloTimer = setTimeout(hello, attempts <= 3 ? 1000 : 4000);
  }
  function admit(id, stamp) {
    if (!host || !token(stamp) || id === me) return;
    const p = player(id);
    if (!p || p.connected === false) return;
    if (peers.get(id)?.login === stamp) return announce(id);
    let i = slots.indexOf(id);
    if (i === -1) i = slots.indexOf(null);
    if (i <= 0) return;
    if (peers.delete(id)) {
      out.drop(id);
      announce();
    }
    pieces.delete(id);
    slots[i] = id;
    peers.set(id, { login: stamp });
    announce();
  }
  function accept(roster) {
    if (host || !Array.isArray(roster) || roster.length !== LIMIT || roster[0]?.[0] !== maker) return;
    const names = new Set();
    let mine = -1;
    for (const [i, row] of roster.entries()) {
      if (row === null) continue;
      if (!Array.isArray(row) || typeof row[0] !== 'string' || !token(row[1]) || names.has(row[0])) return;
      names.add(row[0]);
      if (row[0] === me && row[1] === login) mine = i;
    }
    if (mine < 1) return;
    clearTimeout(helloTimer);
    let changed = seat !== mine;
    seat = mine;
    roster.forEach((row, i) => {
      // The socket may already be back by the time an older roster arrives.
      // Don't reattach that wizard until the creator confirms a new login.
      const previous = retired[i];
      const stale = previous && row?.[0] === previous.id && row[1] === previous.login;
      const p = row && !stale && player(row[0]);
      const id = p && p.connected !== false ? p.id : null;
      if (slots[i] === id && (!id || peers.get(id)?.login === row[1])) return;
      changed = true;
      pieces.delete(slots[i]);
      peers.delete(slots[i]);
      slots[i] = id;
      if (id) peers.set(id, { login: row[1] });
    });
    if (changed) status(true);
  }
  function disconnect() {
    if (!connected) return;
    clearTimeout(helloTimer);
    out.clear();
    peers.clear();
    pieces.clear();
    status(false, 'reconnecting');
  }
  function resume() {
    if (stopped || connected || room.status !== 'connected') return;
    const owner = player(maker);
    if (!owner) return fail({ code: 'friends_ended' });
    if (owner.connected === false) return;
    login = nonce();
    attempts = serial = control = 0;
    if (host) {
      seat = 0;
      slots[0] = me;
      slots.forEach((id, i) => { if (id && !player(id)) slots[i] = null; });
      peers.set(me, { login });
      status(true);
      out.enqueue({ resume: login });
    } else {
      slots.fill(null);
      status(true);
      hello();
    }
  }
  function changed(p, left = false) {
    if (stopped) return;
    if (p.id === maker) {
      if (left) return fail({ code: 'friends_ended' });
      if (p.connected === false) disconnect();
      else resume();
    } else if (left || p.connected === false) {
      const i = slots.indexOf(p.id);
      if (!host && i > 0 && peers.has(p.id)) retired[i] = { id: p.id, login: peers.get(p.id).login };
      if (left && i > 0) slots[i] = null;
      out.drop(p.id);
      pieces.delete(p.id);
      // Every page sees the SDK drop independently. A guest needn't wait
      // for a sleeping creator to reject a departed peer's late streams.
      if (peers.delete(p.id) && connected) {
        if (host) announce();
        else status(true);
      }
    }
  }

  function deliver(item, id, stream) {
    const peer = peers.get(id);
    if (!paired || !peer || peer.login !== item.login || !object(item.m)) return;
    if (stream) {
      if (item.m.op !== 'player' || item.m.edge || item.m.frame?.warp ||
          !Number.isSafeInteger(item.n) || item.n <= (peer.n ?? 0) ||
          (peer.control != null && peer.control !== item.c)) return;
      peer.n = item.n;
    } else if (item.m.op === 'player') {
      peer.control = item.c;
      peer.n = item.n;
    }
    onMessage(item.m, slots.indexOf(id));
  }
  function receive(batch, id) {
    if (!connected || id === me || !id || batch?.bw !== 1 || !Array.isArray(batch.items) || batch.items.length > 128) return;
    for (let item of batch.items) {
      if (!object(item) || stopped) continue;
      if (item.hello) { admit(id, item.hello); continue; }
      if (id === maker && item.roster) { accept(item.roster); continue; }
      if (id === maker && token(item.resume)) {
        if (paired && peers.get(maker)?.login !== item.resume) { disconnect(); resume(); }
        continue;
      }
      if (!live(id)) continue;
      if (typeof item.part === 'string') {
        if (item.index === 0) pieces.set(id, { next: 0, data: '' });
        const chunk = pieces.get(id);
        if (!chunk || item.index !== chunk.next++ || chunk.data.length + item.part.length > FRAME) {
          pieces.delete(id);
          continue;
        }
        chunk.data += item.part;
        if (!item.last) continue;
        pieces.delete(id);
        try { item = JSON.parse(chunk.data); } catch { continue; }
        if (!object(item)) continue;
      }
      deliver(item, id, false);
    }
  }
  function stream(bytes, id) {
    if (!paired || !live(id) || !bytes?.byteLength || bytes.byteLength > 1024) return;
    let item;
    try { item = JSON.parse(decoder.decode(bytes)); } catch { return; }
    if (object(item)) deliver(item, id, true);
  }
  function send(m, to) {
    if (!paired || !object(m) || room.status !== 'connected') return false;
    const id = to == null ? null : slots[to];
    if (to != null && (!live(id) || id === me)) return false;
    const item = { login, m };
    if (m.op === 'player') {
      item.n = ++serial;
      // A delayed fast frame must never rewind a reliable press, release,
      // teleport or guard change, even when the two lanes cross in flight.
      if (fast && !id && !m.edge && !m.frame?.warp && control) {
        item.c = control;
        const bytes = encoder.encode(JSON.stringify(item));
        if (bytes.length <= 1024) {
          try { return room.stream(bytes) !== false; }
          catch { fast = false; }
        }
      }
      item.c = id ? control || undefined : item.n;
    }
    if (!out.enqueue(item, id, m.op === 'world')) return false;
    if (item.c && !id) control = item.c;
    return true;
  }
  async function copyInvite() {
    if (!connected || !host) return false;
    try {
      const result = await room.invite();
      if (result?.link) invite = result.link;
      events?.copy(!!result?.copied, !!result?.link);
      return !!result?.copied;
    } catch {
      events?.copy(false, false);
      return false;
    }
  }

  async function start() {
    const joined = await openRoom();
    if (stopped) { joined.room.leave(); return; }
    room = joined.room;
    host = joined.host;
    me = room.me.id;
    maker = room.data?.maker;
    if (!maker || (maker === me) !== host) return fail({ code: 'friends_ended' });
    out = outbox(room, fail);
    listen('message', receive);
    listen('stream', stream);
    listen('status', state => state === 'connected' ? resume() : disconnect());
    listen('player', p => changed(p));
    listen('leave', p => changed(p, true));
    listen('close', fail);
    listen('error', e => { if (e.code === 'too_fast' || e.code === 'too_big') fail(e); });
    if (room.status === 'closed') return fail({ code: 'lost' });
    resume();
  }
  start().catch(fail);
  return {
    send, close, copyInvite,
    flush() { out?.flush(); },
    get connected() { return connected; },
    get paired() { return paired; },
    get seat() { return seat; },
    get code() { return room?.code ?? ''; },
    get invite() { return host && connected ? invite || room.code : ''; },
  };
}
