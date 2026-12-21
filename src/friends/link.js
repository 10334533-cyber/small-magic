// Friend sessions are served only from the local playtest server. Each URL is
// a seat key. The host learns the other URL only through its own handshake.
const MAX_FRAME = 256 * 1024 + 4096; // Snapshot plus envelope.
const MAX_QUEUE = 4 * 1024 * 1024;
const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);

export function createLink({ onMessage, onStatus }) {
  const page = new URL(location.href);
  const role = page.searchParams.get('friends');
  const privateHost = /^\d+\.\d+\.\d+\.\d+$/.test(page.hostname) && /^(?:127\.0\.0\.1$|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(page.hostname);
  if (!privateHost || !['http:', 'https:'].includes(page.protocol) || !['host', 'guest'].includes(role) ||
      !/^\/[a-zA-Z0-9_-]{32}\/$/.test(page.pathname)) throw Error('Open the local friend link to play together.');

  const endpoint = new URL('link', page);
  endpoint.protocol = page.protocol === 'https:' ? 'wss:' : 'ws:';
  const encoder = new TextEncoder();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let socket, timer, stopped = false, delay = 500;
  let connected = false, paired = false, invite = '';

  function status(online, together, reason) {
    connected = online;
    paired = together;
    onStatus?.({ connected, paired, ...(reason ? { reason } : {}) });
  }

  function retry() {
    if (stopped) return;
    timer = setTimeout(connect, delay);
    delay = Math.min(5000, delay * 2);
    status(false, false, 'reconnecting');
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
      try { packet = JSON.parse(control ? data : decoder.decode(data)); }
      catch { return; }
      if (!isObject(packet)) return;
      if (control) {
        if (typeof packet.paired !== 'boolean') return;
        if (role === 'host' && /^\/[a-zA-Z0-9_-]{32}\/\?sandbox&friends=guest$/.test(packet.invite)) {
          invite = new URL(packet.invite, page).href;
        }
        delay = 500;
        status(true, packet.paired);
      } else if (paired) {
        onMessage?.(packet);
      }
    };
  }

  connect();
  return {
    get connected() { return connected; },
    get paired() { return paired; },
    get invite() { return invite; },
    send(obj) {
      if (!paired || socket?.readyState !== WebSocket.OPEN || !isObject(obj)) return false;
      try {
        const bytes = encoder.encode(JSON.stringify(obj));
        if (bytes.length > MAX_FRAME || socket.bufferedAmount + bytes.length > MAX_QUEUE) return false;
        socket.send(bytes);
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
      status(false, false, 'closed');
    },
  };
}
