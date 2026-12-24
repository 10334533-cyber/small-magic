import { friendRole, guestCode, patchFriend, supportsFriends } from './mode.js';

const marker = { game: 'small-magic', mode: 'sandbox', v: 1 };
const error = (code, message) => Object.assign(new Error(message), { code });
const unavailable = () => error('friends_unavailable', 'Open this Sandbox invite on Patch.');
const matches = room => room?.data?.game === marker.game && room.data.mode === marker.mode;
const left = '#friends-left';

export function canInvite() {
  return !friendRole && supportsFriends();
}

// Preserve display and quality options. Never inherit a Duel, boss, or
// Classic Meadow route in a fresh shared world. Keep the room code out of
// HTTP requests and referrers. Switching modes always replaces this frame.
function navigate(role, code) {
  const url = new URL(location.href);
  for (const key of ['friends', 'room', 'sandbox', 'map', 'site', 'view', 'boss', 'classic', 'versus', 'arena',
    'hands', 'royale', 'drill', 'level', 'life', 'heat', 'far', 'quick', 'friend']) url.searchParams.delete(key);
  if (role !== 'title') url.searchParams.set('sandbox', '');
  if (role === 'host' || role === 'guest') url.searchParams.set('friends', role);
  url.hash = code ? 'friends=' + code : role === 'host' ? '' : left;
  location.replace(url.toString().replace(/\bsandbox=(?=&|#|$)/, 'sandbox'));
}

export function hostFriends() {
  if (!canInvite()) return false;
  navigate('host');
  return true;
}
export function leaveFriends() { navigate('title'); }
export function soloSandbox() { navigate('solo'); }

// Patch's parent can still have the original invite in its address after a
// player leaves. Do not join it again on the way back through the title.
export async function launchRoom(patch) {
  if (globalThis.location?.hash === left) return null;
  try { return (await patch?.getLaunch?.())?.room ?? null; }
  catch { return null; }
}

function checkGuest(room) {
  if (!supportsFriends()) throw unavailable();
  if (!matches(room) || room.data.v !== marker.v || !/^[A-Z2-9]{6}$/.test(room.code))
    throw error('friends_version', 'Reload Small Magic to join this Sandbox.');
  if (!room.data.maker || !room.players.some(p => p.id === room.data.maker && p.id !== room.me.id))
    throw error('friends_ended', 'The host has left this Sandbox.');
}

// getLaunch provides a code without a game mode. Only the joined room has
// the marker. Hand it off before installing any Duel listeners or sending
// a greeting. Unlike an in-game reconnect, this transition changes pages.
export function routeSandboxInvite(room) {
  if (!matches(room)) return false;
  const code = room.code;
  try { checkGuest(room); }
  finally { room.leave(); }
  navigate('guest', code);
  return true;
}

// Called once on entering the playable world. Patch automatically recovers
// the same seat on reconnect. Never fall back to a Duel if an invite expires.
export async function openPatchRoom() {
  if (!patchFriend || !supportsFriends()) throw unavailable();
  const host = friendRole === 'host';
  const rooms = window.patch.rooms;
  const room = host
    ? await rooms.create({ mode: marker.mode, max: 4, listed: false, keep: 0, data: { ...marker } })
    : await rooms.join(guestCode);
  try {
    // Patch may move room.host when a tab loses focus. The original
    // creator still owns this world and its destruction history.
    if (host) room.setData({ ...marker, maker: room.me.id });
    else checkGuest(room);
    return { room, host };
  } catch (e) {
    room.leave();
    throw e;
  }
}
