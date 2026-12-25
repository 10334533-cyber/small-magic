// Local playtest transport. Each URL identifies one seat, reusing it when
// rejoining. The host receives the next available guest link on each change.
import { coopSeat } from '../coop/mode.js';

const MAX_FRAME = 256 * 1024 + 4096; // Snapshot plus envelope.
const MAX_QUEUE = 4 * 1024 * 1024;
const validSeat = i => Number.isInteger(i) && i >= 0 && i < 4;
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

export function createLink({ onMessage, onStatus }) {
  const here = location;
  const page = new URL(here.href);
  const coop = coopSeat(page.search);
  const role = coop ?? page.searchParams.get('friends');
  const privateHost = /^\d+\.\d+\.\d+\.\d+$/.test(page.hostname) && /^(?:127\.0\.0\.1$|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(page.hostname);
  if (!privateHost || !['http:', 'https:'].includes(page.protocol) || !['host', 'guest'].includes(role) ||
      !/^\/[a-zA-Z0-9_-]{32}\/$/.test(page.pathname)) throw Error('Open the local friend link to play together.');

  const endpoint = new URL('link', page);
  if (coop) endpoint.search = page.search;
  endpoint.protocol = page.protocol === 'https:' ? 'wss:' : 'ws:';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let socket, timer, stopped = false, delay = 500;
  let connected = false, paired = false, invite = '', seat = -1, players = [];

  function status(online, roster, reason) {
    connected = online;
    players = roster;
    paired = online && players.length > 1 && players.some(p => p.seat === 0);
    if (!online) invite = '';
    onStatus?.({ connected, paired, seat, players, ...(reason ? { reason } : {}) });
  }

  function retry() {
    if (stopped) return;
    timer = setTimeout(connect, delay);
    delay = Math.min(5000, delay * 2);
    status(false, [], 'reconnecting');
  }

  function connect() {
    if (stopped) return;
    let ws;
    try { ws = new WebSocket(endpoint.href); }
    catch { retry(); return; }
    socket = ws;
    ws.binaryType = 'arraybuffer';
    ws.onclose = () => {
      if (socket !== ws) return;
      socket = null;
      retry();
    };
    // Only the relay can send text. Peer payloads are always binary JSON, so
    // no game message can impersonate a join, leave or invitation.
    ws.onmessage = ({ data }) => {
      if (socket !== ws || stopped) return;
      let packet;
      const control = typeof data === 'string';
      const bytes = control ? null : new Uint8Array(data);
      try { packet = JSON.parse(control ? data : decoder.decode(bytes.subarray(1))); }
      catch { return; }
      if (!isObject(packet)) return;
      if (control) {
        // Only the relay can retarget a guest. Keep their seat token and
        // device preferences and accept only the game's known fights.
        if (coop === 'guest' && typeof packet.boss === 'string' && typeof packet.level === 'string') {
          const next = new URL(page);
          next.searchParams.set('boss', packet.boss);
          next.searchParams.set('level', packet.level);
          if (coopSeat(next.search) !== 'guest') return;
          stopped = true;
          socket = null;
          ws.close(1000);
          status(false, [], 'switching');
          here.replace(next.href);
          return;
        }
        const roster = packet.players;
        if (!validSeat(packet.seat) || (role === 'host') !== (packet.seat === 0) ||
            (seat !== -1 && packet.seat !== seat) || !Array.isArray(roster) || roster.length > 4 ||
            !roster.every(p => validSeat(p?.seat) && typeof p.name === 'string') ||
            new Set(roster.map(p => p.seat)).size !== roster.length ||
            !roster.some(p => p.seat === packet.seat)) return;
        seat = packet.seat;
        const guest = coop ? /^\/[a-zA-Z0-9_-]{32}\/\?sandbox&boss=(?:sun|night)&level=(?:easy|normal|hard)&coop=guest$/
          : /^\/[a-zA-Z0-9_-]{32}\/\?sandbox&friends=guest$/;
        invite = role === 'host' && guest.test(packet.invite)
          ? new URL(packet.invite, page).href : '';
        delay = 500;
        status(true, roster);
      } else if (paired && bytes[0] !== seat && players.some(p => p.seat === bytes[0])) {
        onMessage?.(packet, bytes[0]);
      }
    };
  }

  connect();
  return {
    get connected() { return connected; },
    get paired() { return paired; },
    get invite() { return invite; },
    get seat() { return seat; },
    send(obj, to) {
      if (!paired || socket?.readyState !== WebSocket.OPEN || !isObject(obj)) return false;
      if (to != null && (to === seat || !players.some(p => p.seat === to))) return false;
      try {
        const bytes = encoder.encode(JSON.stringify(obj));
        if (bytes.length > MAX_FRAME || socket.bufferedAmount + bytes.length + 1 > MAX_QUEUE) return false;
        const frame = new Uint8Array(1 + bytes.length);
        frame[0] = to ?? 255;
        frame.set(bytes, 1);
        socket.send(frame);
        return true;
      } catch { return false; }
    },
    close() {
      if (stopped) return;
      stopped = true;
      clearTimeout(timer);
      const previous = socket;
      socket = null;
      previous?.close(1000);
      status(false, [], 'closed');
    },
  };
}
