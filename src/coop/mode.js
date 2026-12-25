// The two transports share fight settings, never credentials. A plain boss
// link, a Duel and an invite for Bellwater all stay outside this mode.
const display = {
  nopad: [''], nosound: [''], touch: ['0', '1'], q: ['performance', 'low', 'medium', 'high'],
};
const settings = {
  sandbox: [''], boss: ['sun', 'night'], level: ['easy', 'normal', 'hard'], coop: ['host', 'guest'],
  ...display,
};

export const fightSettings = (boss, level) => settings.boss.includes(boss) && settings.level.includes(level);

// Carry display preferences across a navigation, but never carry over any
// unrelated game mode, testing flag, room ID or solo fight override.
export function coopUrl() {
  const url = new URL(location.href);
  for (const key of [...url.searchParams.keys()]) {
    if (key === 'touch' && !url.searchParams.get(key)) url.searchParams.set(key, '1');
    if (!Object.hasOwn(display, key) || !display[key].includes(url.searchParams.get(key)) ||
        url.searchParams.getAll(key).length !== 1) url.searchParams.delete(key);
  }
  return url;
}

// Keep the relay's accepted queries and the game's launch conditions identical.
export function coopSeat(search) {
  const query = new URLSearchParams(search);
  if (!query.has('sandbox') || !query.has('boss') || !query.has('level')) return null;
  for (const [key, value] of query) {
    if (!Object.hasOwn(settings, key) || !settings[key].includes(value) || query.getAll(key).length !== 1) return null;
  }
  return query.get('coop');
}

const page = globalThis.location;
const query = new URLSearchParams(page?.search);
const lan = !!page && ['http:', 'https:'].includes(page.protocol) &&
  /^\/[A-Za-z0-9_-]{32}\/$/.test(page.pathname) &&
  /^\d+\.\d+\.\d+\.\d+$/.test(page.hostname) &&
  /^(?:127\.0\.0\.1$|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(page.hostname);
export function supportsCoop() {
  const rooms = globalThis.window?.patch?.rooms;
  return !lan && !query.has('capture') && !query.has('patch-test') && !query.has('nowizard') &&
    typeof rooms?.create === 'function' && typeof rooms.join === 'function';
}
const role = coopSeat(query);
export const coopCode = /^#coop=([A-Z2-9]{6})$/.exec(page?.hash)?.[1] ?? null;
export const patchCoop = (role === 'host' || (role === 'guest' && !!coopCode)) && supportsCoop();
export const coopRole = lan || patchCoop ? role : null;
