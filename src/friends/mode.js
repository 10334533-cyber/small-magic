import { VALE } from '../vale/layout.js';
import { mobileDevice } from '../mobile-device.js';

// Ordinary Sandbox and Duel launches must never create a party. Tokenised
// LAN links remain independent of the SDK (including in local test builds).
const page = globalThis.location;
const query = new URLSearchParams(page?.search);
const role = query.get('friends');
const lan = VALE && (role === 'host' || role === 'guest') &&
  /^\/[a-zA-Z0-9_-]{32}\/$/.test(page?.pathname) &&
  /^\d+\.\d+\.\d+\.\d+$/.test(page?.hostname) &&
  /^(?:127\.0\.0\.1$|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(page?.hostname);

export function supportsFriends() {
  const rooms = globalThis.window?.patch?.rooms;
  return !mobileDevice && (!query.has('touch') || query.get('touch') === '0') &&
    !query.has('capture') && !query.has('nowizard') && !query.has('patch-test') &&
    typeof rooms?.create === 'function' && typeof rooms.join === 'function';
}
export const guestCode = /^#friends=([A-Z2-9]{6})$/.exec(page?.hash)?.[1] ?? null;
export const patchFriend = VALE && !lan && supportsFriends() &&
  (role === 'host' || (role === 'guest' && !!guestCode));
export const friendRole = lan || patchFriend ? role : null;

// The shared bar is session-only. In particular, do not let Time rewind a
// single participant's history or replace the saved solo loadout.
export const friendKit = ['purple', 'red', 'vermilion', 'explosion', 'lodestar', 'cleave', 'chains', 'nadir', 'zenith',
  'domain', 'rift', 'fire', 'frost', 'wind', 'growth',
  'smite', 'gaze', 'constellation', 'earth', 'singularity', 'tornado', 'gather'];

// Short studies for the shared book. Keep the solo wizard's notes intact.
const studies = {
  fire: 'A bolt that bursts where it lands. Put one into a whirlwind and the whole thing catches.',
  frost: 'Freezes water and slows a wizard caught in the stream. Even a burning Tornado goes out.',
  wind: 'A gust that strips leaves and drives fire on. A shield stops the sting but the wind still pushes.',
  growth: 'Grass and flowers return to burnt ground. Turn the stream on a friend to warm them and mend their wounds.',
  red: 'A star that flings everything away. Shoot it through the heart of a friend’s Blue and out comes Purple.',
  lodestar: 'A wandering orb that swallows bolts. Hold it still for a friend to shoot Red through it.',
  purple: 'This star goes through walls and all seven layers of a shield. Two that meet burst together.',
  zenith: 'A sun grows above your staff and carries you skyward. Throw it into another sun and the two become one.',
  cleave: 'The hill comes apart along the line you draw. A well-timed cut can split a bolt in flight.',
  chains: 'Seals of light hang a wizard in chains. Even the last layer of their shield can stop them.',
  tornado: 'A whirlwind led by your staff. Fire sets it ablaze. Frost puts it out again.',
};
export function sharedStudy(spell) {
  const says = studies[spell.key];
  return says ? { ...spell, says } : spell;
}
