import { VALE } from '../vale/layout.js';

// Only a private playtest link opts in. Ordinary Sandbox links and Patch's
// existing duel invites have no shared-world behaviour or transport.
const page = globalThis.location;
const role = new URLSearchParams(page?.search).get('friends');
export const friendRole = VALE && (role === 'host' || role === 'guest') &&
  /^\/[a-zA-Z0-9_-]{32}\/$/.test(page?.pathname) &&
  /^\d+\.\d+\.\d+\.\d+$/.test(page?.hostname) &&
  /^(?:127\.0\.0\.1$|192\.168\.|10\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(page?.hostname) ? role : null;

// The shared bar is session-only. In particular, do not let Time rewind a
// single participant's history or replace the saved solo loadout.
export const friendKit = ['purple', 'red', 'vermilion', 'explosion', 'lodestar', 'cleave', 'chains', 'nadir', 'zenith',
  'domain', 'rift', 'fire', 'frost', 'wind', 'growth'];
