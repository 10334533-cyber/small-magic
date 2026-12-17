// Guests, asked to sign in: a guest plays every duel, but Patch keeps nothing of theirs (no rank, no stats), so they are
// asked. How hard is being tried, each guest in one of three ways for good (kept on this browser), so that the game's
// numbers say which brings the most players to sign in and which sends them away:
//   control  the line under a match's end, as ever ("Sign in to play ranked"), said as shown like the others' screens
//   prompt   after every match: Sign in first, and Play as guest under it
//   gate     as prompt; and from their third match on, another match needs them signed in (practice never does)
// Said for the game's numbers (events.js), and only these say a guest's way (duel_ended says nothing of who played):
// signin_prompt_shown { where, arm, guest_matches, won }, sent in every way, the control's line too,
// signin_prompt_choice { where, arm, choice: sign_in or guest, guest_matches }, signin_result { where, arm, outcome:
// signed_in or declined, guest_matches }. `where` is also the reason Patch is given for asking (after_win,
// after_match, ranked_gate), which it keeps with the sign-up.
import { track } from './events.js';

const ARM_KEPT = 'small-magic.signin-arm', COUNT_KEPT = 'small-magic.guest-matches';
export const ARMS = [['control', 0.4], ['prompt', 0.4], ['gate', 0.2]];
export const GATE_AFTER = 3;

const kept = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k, v) => { try { localStorage.setItem(k, String(v)); } catch { /* not kept: a new way each visit */ } };

function armOf() {
  // (a test player's page may be put in a way by hand, `?arm=`: no one else's)
  const q = new URLSearchParams(location.search), forced = q.has('test') ? q.get('arm') : null;
  if (ARMS.some(([a]) => a === forced)) return forced;
  const was = kept(ARM_KEPT);
  if (ARMS.some(([a]) => a === was)) return was;
  let r = Math.random(), arm = ARMS[0][0];
  for (const [a, share] of ARMS) { if (r < share) { arm = a; break; } r -= share; }
  keep(ARM_KEPT, arm);
  return arm;
}

export function createGuest({ onSigned = () => {} } = {}) {
  const arm = armOf();
  let matches = Number(kept(COUNT_KEPT)) || 0;
  const seen = new Set();
  return {
    arm,
    get matches() { return matches; },
    /** A guest's match against another player has ended. */
    counted() { matches++; keep(COUNT_KEPT, matches); },
    /** Whether another match needs them signed in now. */
    get gated() { return arm === 'gate' && matches >= GATE_AFTER; },
    /** Whether a match's end asks them first. */
    get asks() { return arm !== 'control'; },
    /** Asked where (once a match, for each place). */
    shown(where, extra = {}) { const k = `${where} ${matches}`; if (seen.has(k)) return; seen.add(k); track('signin_prompt_shown', { where, arm, guest_matches: matches, ...extra }); },
    /** They went on as a guest instead. */
    passed(where) { track('signin_prompt_choice', { where, arm, choice: 'guest', guest_matches: matches }); },
    /** They chose Sign in: Patch asks them, and says who they are, or null if they would rather not. */
    async ask(where) {
      track('signin_prompt_choice', { where, arm, choice: 'sign_in', guest_matches: matches });
      const p = await Promise.resolve(window.patch?.getPlayer?.({ signIn: true, reason: where })).catch(() => null);
      track('signin_result', { where, arm, outcome: p ? 'signed_in' : 'declined', guest_matches: matches });
      if (p) onSigned(p);
      return p ?? null;
    },
  };
}
