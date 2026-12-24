import { FRIEND_COLOURS, friendName } from './colours.js';
import { leaveFriends } from './entry.js';
import { createPatchLink } from './patch-link.js';
import './welcome.css';

const flourish = `<svg class="corner" viewBox="0 0 82 82" aria-hidden="true">
  <path d="M4 81V23Q23 23 23 4H81M11 62V30Q30 28 30 11H62M21 42Q40 40 42 21" fill="none" stroke="currentColor" stroke-width="1.2"/>
  <path fill="currentColor" d="M11 1Q12 10 21 11Q12 12 11 21Q10 12 1 11Q10 10 11 1 M32 23L36 29 29 36 25 31Z M4 45L7 53 4 61 1 53Z M45 4L53 1 61 4 53 7Z"/>
</svg>`;
const sparkle = `<svg viewBox="0 0 40 40" aria-hidden="true" class="sparkle">
  <path fill="currentColor" d="M18 5C19 16 21 20 31 21C21 22 19 26 18 37C17 26 15 22 5 21C15 20 17 16 18 5ZM30 4Q31 10 36 11Q31 12 30 18Q29 12 24 11Q29 10 30 4Z"/>
</svg>`;
const crown = `<svg class="crown" viewBox="0 0 40 24" aria-hidden="true">
  <path d="M6 18L2 4L13 11L20 1L27 11L38 4L34 18Z M7 21H33" stroke="#663819" stroke-width="2.2" stroke-linejoin="round" fill="#ffe498"/>
  <path d="M8 20H32" stroke="#ffe197" stroke-width="1.6"/><path fill="#93413b" d="M20 8L23 12 20 16 17 12Z"/>
</svg>`;
const chain = `<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" fill="none">
  <path d="M10 7l2-2a5 5 0 0 1 7 7l-3 3a5 5 0 0 1-7 0M14 17l-2 2a5 5 0 1 1-7-7l3-3a5 5 0 0 1 7 0"/>
</svg>`;

// Open the room alongside the terrain and wizard. The simulation takes
// over this same connection, even if the host has already sent the link.
export function openWelcome(events) {
  const el = document.createElement('section');
  el.id = 'friends-welcome';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-labelledby', 'friends-heading');
  el.innerHTML = `<div class="parchment">
    <div class="corners" aria-hidden="true">${flourish.repeat(4)}</div>
    <button class="back" aria-label="Leave room" title="Leave room">×</button>
    <div class="company">
      <div class="eyebrow"><i></i>Private Sandbox<i></i></div>
      <h1 id="friends-heading">Bellwater Vale</h1>
      <div class="seats" aria-live="polite">
        ${FRIEND_COLOURS.map((colour, i) => `<div class="seat" style="--dye:${colour}">
          <div class="seal"><i></i>${sparkle}${i ? '' : crown}</div>
          <bdi>${i ? 'Open' : 'You'}</bdi>
        </div>`).join('')}
      </div>
    </div>
    <div class="actions">
      <button class="copy" disabled>${chain}<span>Creating room…</span></button>
      <input class="link" type="text" readonly aria-label="Sandbox invite link" hidden>
      <button class="fire" role="switch" aria-checked="false" aria-label="Friendly fire">
        <i aria-hidden="true"></i>Friendly fire <span>Off</span><b aria-hidden="true"></b>
      </button>
      <button class="play" disabled>Loading Bellwater…</button>
      <p class="note" role="status">Friends can join while you play.</p>
    </div>
  </div>`;
  document.body.append(el);
  const get = sel => el.querySelector(sel);
  const copy = get('.copy'), caption = get('.copy span'), link = get('.link');
  const fire = get('.fire'), play = get('.play'), note = get('.note'), back = get('.back');
  const slots = [...el.querySelectorAll('.seat')];
  let latest, handlers, session, start, closed = false, online = false, full = false;
  let copying = false, timer, friendly = false;
  function refresh() {
    if (latest?.ended) return;
    play.disabled = !session || !online;
    play.textContent = !session ? 'Loading Bellwater…' : !online ? 'Connecting…' : 'Start playing';
    copy.disabled = !online || full || copying;
    note.textContent = full ? 'All four wizards are here.' : 'Friends can join while you play.';
    if (full || !online) {
      clearTimeout(timer);
      timer = null;
      link.hidden = true;
      caption.textContent = full ? 'Room full' : latest ? 'Reconnecting…' : 'Creating room…';
    } else if (!timer && !copying) caption.textContent = 'Copy invite link';
  }
  function roster(players) {
    full = players.length === 4;
    for (const [i, slot] of slots.entries()) {
      const p = players.find(p => p.seat === i);
      const name = p ? friendName(p) : i ? 'Open' : 'You';
      const label = slot.querySelector('bdi');
      label.textContent = name;
      slot.title = p ? name + (i ? '' : ' · Host') : 'Open seat';
      slot.classList.toggle('joined', !!p);
    }
    refresh();
  }
  // Answer the seat handshake even on a slow load. Until the world starts
  // there is no simulation to catch up on, just the latest party roster.
  const connection = createPatchLink({
    events,
    onMessage: (m, from) => handlers?.onMessage(m, from),
    onStatus(s) {
      latest = s;
      handlers?.onStatus(s);
      if (closed) return;
      if (s.ended) {
        if (handlers) return hide();
        caption.textContent = 'Room unavailable';
        note.textContent = s.reason;
        play.disabled = fire.disabled = copy.disabled = true;
        return;
      }
      online = s.connected;
      roster(s.players);
      if (friendly && !s.paired) session?.setFriendlyFire(true);
    },
  });
  copy.onclick = async () => {
    if (copy.disabled || closed) return;
    clearTimeout(timer);
    copying = true;
    caption.textContent = 'Copying…';
    link.hidden = true;
    refresh();
    const copied = await connection.copyInvite();
    copying = false;
    if (closed || latest?.ended) return;
    const manual = !copied && /^https?:\/\//i.test(connection.invite);
    caption.textContent = copied ? 'Link copied' : manual ? 'Select link below' : 'Try copying again';
    if (manual && online && !full) {
      link.value = connection.invite;
      link.hidden = false;
      link.focus();
      link.select();
    }
    timer = setTimeout(() => { timer = null; refresh(); }, 2400);
    refresh();
    if (copied && !full && document.documentElement.classList.contains('touch-mode'))
      note.textContent = 'Return here after sending your invite.';
  };
  link.onclick = () => link.select();
  fire.onclick = () => {
    friendly = !friendly;
    fire.setAttribute('aria-checked', String(friendly));
    fire.querySelector('span').textContent = friendly ? 'On' : 'Off';
    session?.setFriendlyFire(friendly);
  };
  back.onclick = leaveFriends;
  play.onclick = e => { if (!play.disabled) start(e); };
  function hide() {
    closed = true;
    clearTimeout(timer);
    el.remove();
  }
  function key(e) {
    if (closed || e.ctrlKey || e.metaKey || e.altKey) return false;
    const buttons = [copy, fire, play, back].filter(b => !b.disabled);
    const i = buttons.indexOf(document.activeElement);
    if (e.code === 'Escape') back.click();
    else if (['ArrowDown','ArrowUp','Tab'].includes(e.code)) {
      const dir = e.code === 'ArrowUp' || e.shiftKey ? -1 : 1;
      buttons[i < 0 ? 0 : (i + buttons.length + dir) % buttons.length].focus();
    } else if (e.code === 'Enter' || e.code === 'Space') {
      if (!e.repeat) (buttons[i] || play).click();
    } else return false;
    return true;
  }
  return {
    connection,
    attach(callbacks) {
      handlers = callbacks;
      if (latest) callbacks.onStatus(latest);
      if (latest?.ended) hide();
    },
    show() {},
    hide, key,
    ready(friends, go) {
      session = friends;
      start = go;
      session.setFriendlyFire(friendly);
      refresh();
    },
  };
}
