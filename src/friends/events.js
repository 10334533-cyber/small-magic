// Patch gives one play 20 events per minute, including the title and
// Sandbox. Keep Friends bounded even when roster or transport state flaps.
import { secs, track } from '../events.js';

const reasons = new Set([
  'pagehide', 'left', 'load', 'seat_changed', 'friends_ended', 'friends_unavailable',
  'friends_version', 'room_not_found', 'room_full', 'joined_again', 'removed',
  'lost', 'too_fast', 'too_big', 'missing',
]);

// One click per document. Opening and backing out of the solo confirmation
// repeatedly should count as a single visit showing interest.
let clicked = false;
export function inviteClicked(source, mobile) {
  if (clicked) return;
  clicked = true;
  track('friends_invite_clicked', { source: source === 'pause' ? 'pause' : 'title', mobile: !!mobile });
}

export function createFriendEvents({ role, mobile }) {
  const host = role === 'host';
  let ended = false, online = false, connected = false, invite;
  let disconnects = 0, reconnects = 0, peak = 0, sparred = false;
  let elapsed = 0, runningSince;
  const optional = [];

  // The room can be open before the game loads. Measure active shared play
  // separately from page time. Reading the clock only at edges keeps this
  // out of the steady-state frame path.
  function pause() {
    if (runningSince === undefined) return;
    elapsed += performance.now() - runningSince;
    runningSince = undefined;
  }
  function visibility() { if (document.hidden) pause(); }
  function hide(e) {
    if (e.persisted) pause();
    else end('pagehide');
  }
  globalThis.document?.addEventListener('visibilitychange', visibility);
  globalThis.addEventListener?.('pagehide', hide);

  function send(name, props, secondary = false) {
    const now = performance.now();
    // Reserve created, first invite, joined and ended. Other events share
    // two slots per rolling minute. Their cumulative values survive in end.
    if (secondary) {
      if (optional.length === 2) {
        if (now - optional[0] < 60000) return;
        optional.shift();
      }
      optional.push(now);
    }
    track(name, {
      friends_role: host ? 'host' : 'guest', mobile: !!mobile,
      launch_seconds: secs(now / 1000), peak_size: peak,
      sparred: !host && name === 'friends_joined' ? undefined : sparred,
      disconnects, reconnects, ...props,
    });
  }

  function end(reason) {
    if (ended) return;
    ended = true;
    pause();
    globalThis.document?.removeEventListener('visibilitychange', visibility);
    globalThis.removeEventListener?.('pagehide', hide);
    send('friends_ended', {
      reason: reasons.has(reason) ? reason : 'other',
      stage: peak >= 2 ? 'joined' : connected ? 'waiting' : 'opening',
      seconds: secs(elapsed / 1000), invite,
    });
  }

  function connection(up, terminal, code) {
    if (ended) return;
    if (terminal) return end(code);
    if (online === up) return;
    online = up;
    if (!up) {
      pause();
      if (++disconnects === 1) send('friends_connection', { state: 'interrupted' }, true);
    } else if (!connected) {
      connected = true;
      if (host) {
        peak = 1;
        send('friends_created');
      }
    } else if (++reconnects === 1) {
      send('friends_connection', { state: 'restored' }, true);
    }
  }

  function copy(copied, hasLink) {
    if (!host || ended || invite === 'copied') return;
    // A link shown for manual selection is not a clipboard success.
    if (invite && !copied) return;
    const retry = !!invite;
    invite = copied ? 'copied' : hasLink ? 'manual' : 'failed';
    send('friends_invite', { invite, retry }, retry);
  }

  function sample(size, fire, playing) {
    if (ended) return;
    const shared = online && size >= 2 && size <= 4;
    if (!shared || !playing) pause();
    else if (runningSince === undefined) runningSince = performance.now();
    if (!shared || (size <= peak && (!fire || sparred))) return;

    // Only the synchronized roster counts. The SDK lobby can include guests
    // who never finished loading, or a wizard waiting for the world snapshot.
    const first = peak < 2, larger = size > peak;
    peak = Math.max(peak, size);
    if (fire) sparred = true;
    // A guest can synchronize before the host's first shield and fire state.
    if (first) send('friends_joined', { party_size: size, friendly_fire: host ? !!fire : undefined });
    else if (host) send(larger ? 'friends_peak' : 'friends_sparring', { party_size: size, friendly_fire: !!fire }, true);
  }
  return { connection, copy, sample, end };
}
