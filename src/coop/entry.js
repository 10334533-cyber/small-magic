import { coopCode, coopRole, coopUrl, fightSettings, patchCoop, supportsCoop } from './mode.js';
import { createPatchLink } from '../friends/patch-link.js';
import { watchPortraits } from './portraits.js';

const marker = { game: 'small-magic', mode: 'boss', v: 1 };
const messages = {
  coop_ended: 'The host has left this fight.',
  coop_version: 'Reload Small Magic to join this fight.',
  coop_unavailable: 'Open this invite on Patch.',
  friends_ended: 'The host has left this fight.',
  room_not_found: 'This invite has expired.',
  room_full: 'This party is full.',
  joined_again: 'You joined this fight in another tab.',
  removed: 'You left the room.',
  left: 'You left the room.',
  lost: 'Connection lost. Open the invite to rejoin.',
  missing: 'The host is not responding. Try the invite again.',
};
const errorMessage = code => Object.hasOwn(messages, code) ? messages[code] : 'Could not connect to this party.';
const error = code => Object.assign(new Error(errorMessage(code)), { code });

function navigate(boss, level, code) {
  const url = coopUrl();
  url.searchParams.set('sandbox', '');
  url.searchParams.set('boss', boss);
  url.searchParams.set('level', level);
  url.searchParams.set('coop', code ? 'guest' : 'host');
  // The room code belongs to the frame, never to HTTP requests.
  url.hash = code ? 'coop=' + code : '';
  location.replace(url.toString().replace(/\bsandbox=(?=&|$)/, 'sandbox'));
}

export function canHostCoop() {
  return !coopRole && supportsCoop();
}

export function hostCoop(boss, level) {
  if (!canHostCoop() || !fightSettings(boss, level)) return false;
  navigate(boss, level);
  return true;
}

export function leaveCoop() {
  const url = coopUrl();
  // launchRoom() uses this on the title to ignore the original invite
  // that Patch can still have in the outer page's address bar.
  url.hash = 'friends-left';
  location.replace(url.href);
}

function checkGuest(room) {
  if (!supportsCoop()) throw error('coop_unavailable');
  const data = room.data;
  if ((room.mode != null && room.mode !== marker.mode) ||
      data?.game !== marker.game || data.mode !== marker.mode || data.v !== marker.v ||
      !fightSettings(data.boss, data.level) || !/^[A-Z2-9]{6}$/.test(room.code))
    throw error('coop_version');
  if (!data.maker || !room.players.some(p => p.id === data.maker && p.id !== room.me.id))
    throw error('coop_ended');
}

// The title can only identify the invite's mode after joining. Leave that
// temporary seat before switching pages, without ever sending a Duel greeting.
export function routeCoopInvite(room) {
  if (room?.mode !== marker.mode &&
      !(room?.data?.game === marker.game && room.data.mode === marker.mode)) return false;
  const { code, data } = room;
  try { checkGuest(room); }
  finally { room.leave(); }
  navigate(data.boss, data.level, code);
  return true;
}

export async function openCoopRoom() {
  if (!patchCoop || !supportsCoop()) throw error('coop_unavailable');
  const query = new URLSearchParams(location.search);
  const data = { ...marker, boss: query.get('boss'), level: query.get('level') };
  const host = coopRole === 'host', rooms = window.patch.rooms;
  const room = host
    ? await rooms.create({ mode: marker.mode, listed: false, keep: 0, max: 4, data })
    : await rooms.join(coopCode);
  try {
    // Keep the creator in seat zero if Patch moves its own lobby host.
    if (host) room.setData({ ...data, maker: room.me.id });
    else {
      checkGuest(room);
      if (room.code !== coopCode || room.data.boss !== data.boss || room.data.level !== data.level)
        throw error('coop_version');
    }
    return { room, host };
  } catch (e) {
    room.leave();
    throw e;
  }
}

// Reuse the four-seat Sandbox handshake, roster, replay limits and SDK
// invite + manual-copy fallback. Only poses go over the lossy fast lane.
export function createCoopLink({ onMessage, onStatus, events }) {
  const portraits = new Map();
  let unwatch, closed = false;
  const link = createPatchLink({
    onStatus: info => onStatus({ ...info, portraits }), events, errorMessage,
    async openRoom() {
      const joined = await openCoopRoom();
      if (!closed) unwatch = watchPortraits(joined.room, window.patch, portraits);
      return joined;
    },
    onMessage(m, seat) {
      if (m.op === 'player') onMessage({ kind: 'frame', value: m.frame }, seat);
      else if (typeof m.kind === 'string') onMessage(m, seat);
    },
  });
  const close = link.close;
  link.close = () => { closed = true; unwatch?.(); close(); };
  const send = link.send;
  link.send = (m, seat) => {
    if (typeof m?.kind !== 'string') return false;
    if (m.kind === 'frame') return send({ op: 'player', frame: m.value }, seat);
    if (m.kind === 'land') return send({ ...m, op: 'world' }, seat);
    return send(m, seat);
  };
  return link;
}
