// One of the pause menu's own pages. Its key() also receives D-pad and
// gamepad actions. There are no listeners or animation loops in play.
import { BACK_BUTTON } from '../back-button.js';
import { FRIEND_COLOURS, friendName } from '../friends/colours.js';
import { SITES } from './layout.js';
import { paintAtlas, xAt, zAt, width, height } from './hud-atlas.js';
import './sandbox-travel.css';

// Ink seals identify each destination.
const stops = [
  ['bellbridge', 'M2 18h28M3 24v-6m26 6v-6M6 24a5 5 0 0 1 10 0 5 5 0 0 1 10 0M10 18V11h12v7M8 11l8-8 8 8M14 15v-1a2 2 0 0 1 4 0v1m-5 0h6M3 28q3-2 6 0t6 0 6 0 7 0'],
  ['copper', 'M26 14a10 10 0 1 1-20 0 10 10 0 1 1 20 0M18 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0M16 2v10m0 4v10M4 14h10m4 0h10M7.5 5.5l7 7m3 3 7 7M7.5 22.5l7-7m3-3 7-7M2 28q3-2 6 0t6 0 6 0 6 0l4-1'],
  ['hushwood', 'M12 3L5 14h4l-6 7h5l-6 5h19l-6-5h5l-6-7h4L12 3M12 26v4M21 23h9l-5-6h3L22 7l-2 4M23 23v5'],
  ['star', 'M3 21h22M5 21a9 9 0 0 1 15-6M6 21v7h16v-7m-20 7h24m-15 0v-3a3 3 0 0 1 6 0v3m-2-10L26 7l3 4-12 9m6-10 3 3M9 2l1.2 3.8L14 7l-3.8 1.2L9 12 7.8 8.2 4 7l3.8-1.2Z'],
  ['academy', 'M2 28h28M4 28V13h24v15M2 13l14-9 14 9H2M7 27v-7l2-3 2 3v7m3 0v-7l2-3 2 3v7m3 0v-7l2-3 2 3v7M17.5 9.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'],
  ['saltwind', 'M3 21h26l-5 5H8ZM16 21V3l8 2-8 2M13 8 5 18h8ZM19 9l8 9h-8ZM2 29q3-2 6 0t6 0 6 0 6 0l4-1'],
  ['inn', 'M4 28V5h24M4 12l7-7m1 0v6m12-6v6M9 11h18v14l-9 4-9-4ZM14 15v8h6v-8h-6m6 1h2a2 2 0 0 1 0 4h-2'],
  ['cider', 'M16 12C4 5 1 18 9 27c3 3 5 1 7 1s4 2 7-1c8-9 5-22-7-15ZM16 12q0-6-4-9m4 6q1-7 10-6-2 7-10 6ZM10 15q-3 3 0 7'],
].map(([id, mark]) => ({ ...SITES[id], mark }));

const ink = path => `<svg class="st-ink" viewBox="0 0 32 32" aria-hidden="true"><path d="${path}"/></svg>`;
const arrow = '<svg class="st-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 21 22 12 17 3 22Z"/></svg>';
const rose = `<svg class="st-rose" aria-hidden="true" viewBox="-24 -35 48 60">
  <text y="-24" text-anchor="middle">N</text>
  <circle r="14"/><circle r="16.5" stroke-dasharray="1 2"/>
  <path d="M0-22 4-4 19 0 4 4 0 22-4 4-19 0-4-4Z"/>
  <path fill="currentColor" d="M0 0V-22L4-4 0 0H19L4 4 0 0V22L-4 4 0 0H-19L-4-4Z"/>
</svg>`;
const percent = (x, size) => (Math.min(1, Math.max(0, x / size)) * 100).toFixed(3) + '%';

// Labels sit below the illustrated buildings. All distances and player
// coordinates come from the live simulation, including after destruction.
const labels = {
  copper:[18.5,26.6], hushwood:[48.4,22.8], star:[73.6,16.5], academy:[79.5,38.2],
  bellbridge:[48,54.8], inn:[47.5,69.5], cider:[17.3,62.7], saltwind:[79.5,81.7],
};
// Search near the true map position first. The last few offsets let a
// fourth wizard fit between a crowd and an edge of the parchment.
const offsets = [
  [0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],
  [2,0],[-2,0],[0,2],[0,-2],[2,1],[-2,1],[2,-1],[-2,-1],[1,2],[-1,2],[1,-2],[-1,-2],
  [2,2],[-2,2],[2,-2],[-2,-2],
];
const ornament = '<svg class="st-flourish" viewBox="0 0 196 12" aria-hidden="true"><path d="M0 6 85 5 90 6 85 7ZM196 6 111 5 106 6 111 7ZM98 0 104 6 98 12 92 6Z"/></svg>';
const corner = '<svg class="st-corner" viewBox="0 0 90 90" aria-hidden="true"><path d="M1 83V30L9 22V9H22L30 1H83M9 67V37Q9 30 24 24Q30 9 37 9H67M16 16L21 18L18 21Z"/><path fill="currentColor" d="M9 76 6 68 9 59 12 68ZM76 9 68 6 59 9 68 12ZM24 24Q26 35 35 35Q35 26 24 24Z"/></svg>';

function spread(shared) {
  return `<div class="st-book${shared ? ' st-shared' : ''}">
    <div class="st-frame" role="group" aria-label="Travel destinations">
      <img class="st-art" fetchpriority="low" src="vale/map.webp" alt="" draggable="false" decoding="async">
      ${corner.repeat(4)}
      <div class="st-title"><h2 id="st-heading">Bellwater Vale</h2>${ornament}</div>
      ${stops.map(site => {
        const [x,y] = labels[site.id];
        return `<button type="button" class="st-pin" data-stop="${site.id}"
          style="left:${x}%;top:${y}%">
          <span class="st-label"><span class="st-mark">${ink(site.mark)}</span>${site.name}<span class="st-distance"></span></span></button>`;
      }).join('')}
      <div class="st-player" aria-label="Your position">${arrow}</div>
      ${rose}
      ${shared ? `<div class="st-friend" role="img" hidden>
        <svg viewBox="-12 -12 24 24" aria-hidden="true">
          <path fill="#171327" stroke="currentColor" stroke-width="1.5" d="M0 -11 8 0 0 11 -8 0Z"/>
          <path fill="currentColor" d="M0 -6 4 0 0 6 -4 0Z"/>
        </svg>
        <span dir="auto"></span>
      </div>` : '<button type="button" class="st-switch">Classic Meadow <span aria-hidden="true">›</span></button>'}
      <div class="st-note" role="status" aria-live="polite"></div>
    </div>
    ${shared ? `<div class="st-party"><div>${arrow}You</div></div>` : ''}
  </div>`;
}

function otherMap(meadow) {
  const url = new URL(location.href);
  for (const k of ['site', 'view', 'map']) url.searchParams.delete(k);
  if (meadow) url.searchParams.set('map', 'meadow');
  return url.toString().replace(/([?&])sandbox=(?=&|#|$)/, '$1sandbox');
}

export function createSandboxTravel({ root, ctx, back, resume, controls, hear = () => {}, onOpen, onTravel, onSwitch }) {
  const friends = ctx?.friends;
  const target = ctx ? 'Classic Meadow' : 'Bellwater Vale';
  const el = document.createElement('section');
  el.id = 'sandbox-travel';
  el.hidden = true;
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = BACK_BUTTON + (ctx ? spread(friends) : '') + (friends ? '' : `
    <div class="st-confirm" hidden>
      <img class="st-preview" loading="lazy" src="vale/${ctx ? 'meadow' : 'title'}.webp" alt="">
      ${corner.repeat(4)}
      <div class="st-place">
        <div class="st-rule">Travel to</div>
        <h2 id="st-question">${target}</h2>${ornament}
      </div>
      <p id="st-warning">Leaving resets this world.<br>Your spell keys and settings will carry over.</p>
      <div class="st-answers">
        <button type="button" class="st-stay">Stay here</button>
        <button type="button" class="st-go">Travel</button>
      </div>
    </div>`) + '<div class="st-help"></div>';

  root.append(el);
  const artwork = el.querySelector('.st-art');
  if (artwork) {
    const fallback = () => { if (artwork.isConnected) artwork.replaceWith(paintAtlas(ctx.world)); };
    artwork.addEventListener('error', fallback, { once: true });
    if (artwork.complete && !artwork.naturalWidth) fallback();
  }

  const get = selector => el.querySelector(selector);
  const close = get('.back-btn'), book = get('.st-book'), switchMap = get('.st-switch');
  const pins = [...el.querySelectorAll('.st-pin')];
  const player = get('.st-player'), note = get('.st-note');
  const friend = get('.st-friend'), party = get('.st-party');
  const markers = friend && FRIEND_COLOURS.map((colour, seat) => {
    const pin = seat ? friend.cloneNode(true) : friend;
    if (seat) friend.after(pin);
    pin.dataset.seat = seat;
    pin.style.setProperty('--seat', colour);
    // Phones have room beside or below the chart for a key. Numbers
    // distinguish close friends even without the seat colours.
    const key = document.createElement('div');
    key.hidden = true;
    key.dataset.number = pin.dataset.number = seat + 1;
    key.style.setProperty('--seat', colour);
    key.innerHTML = '<bdi></bdi>';
    party.append(key);
    return { pin, key, name: key.firstChild, label: pin.querySelector('span') };
  });
  const captions = [];
  let friendTimer;
  const confirm = get('.st-confirm'), stay = get('.st-stay'), go = get('.st-go');
  const help = get('.st-help');
  let selected = null, helpKey = '';
  const asking = () => confirm?.hidden === false;
  const choices = () => asking() ? [stay, go] : switchMap ? [...pins, switchMap] : [...pins];
  function device() {
    const mode = controls?.();
    const key = (mode?.choose ?? 'keys') + asking();
    if (helpKey === key) return;
    helpKey = key;
    const action = asking() ? 'Choose' : 'Travel';
    help.innerHTML = mode
      ? `${mode.move} Move <i></i> ${mode.choose} ${action} <i></i> ${mode.back} Back`
      : `<kbd>↑ ↓ ← →</kbd> Move <i></i> <kbd>Enter</kbd> ${action} <i></i> <kbd>Esc</kbd> Back`;
  }

  // Resolve the four positions before placing the names. Close groups fan
  // out a little, leaving both the compass and destination buttons clear.
  function locateFriends(px, py) {
    const touch = document.documentElement.classList.contains('touch-mode');
    const dxStep = touch ? 6.2 : 3.8, dyStep = touch ? 6.9 : 4.6;
    const edge = touch ? 3.3 : 2;
    const occupied = [[px,py]];
    const names = [];
    const near = (points, x, y, dx, dy) =>
      points.some(([a,b]) => Math.abs(x-a) < dx && Math.abs(y-b) < dy);
    for (const marker of markers) marker.active = false;
    for (const who of friends.players) {
      const i = who.seat;
      if (i === friends.mine || !friends.ready || !friends.active(i)) continue;
      const feet = friends.seats[i]?.walker?.feet;
      if (!feet || !Number.isFinite(feet.x) || !Number.isFinite(feet.z)) continue;
      const marker = markers[i];
      marker.active = true;
      const { pin, label } = marker;
      const name = friendName(who);
      if (label.textContent !== name) {
        label.textContent = marker.name.textContent = name;
        pin.setAttribute('aria-label', name + '’s position');
      }
      const x = Math.max(edge, Math.min(100-edge, 100 * xAt(feet.x) / width));
      const y = Math.max(edge, Math.min(100-edge, 100 * zAt(feet.z) / height));
      const sign = x < px ? -1 : 1;
      const up = y < py ? -1 : 1;
      marker.x = x;
      marker.y = y;
      let found = false;
      for (const [dx,dy] of offsets) {
        const a = x + sign * dx * dxStep, b = y + up * dy * dyStep;
        if (a < edge || a > 100-edge || b < edge || b > 100-edge ||
            near(occupied, a, b, dxStep - .2, dyStep - .3)) continue;
        const crowded = touch
          ? near(captions, a, b, 17, 7.2) || (b < 10 && Math.abs(a-50) < 24) || (a < 14 && b > 83)
          : near(captions, a, b, 15, 4.4);
        if (!found || !crowded) {
          marker.x = a;
          marker.y = b;
          found = true;
        }
        if (!crowded) break;
      }
      occupied.push([marker.x, marker.y]);
      pin.style.left = percent(marker.x, 100);
      pin.style.top = percent(marker.y, 100);
    }
    for (const { pin, key, label, active, x, y } of markers) {
      if (pin.hidden === active) pin.hidden = key.hidden = !active;
      if (!active || touch) continue;
      // When several wizards meet, place the outer labels beside their
      // diamonds. Keep the pins anchored even if a town caption wins.
      const side = x < px ? -9.2 : 9.2;
      const choices = [[0,-3.7,'above'], [0,3.7,'below'], [side,0,side < 0 ? 'left' : 'right'],
        [-side,0,side < 0 ? 'right' : 'left']];
      const spot = choices.find(([dx,dy]) => {
        const a = x + dx, b = y + dy;
        return a > 8 && a < 92 && b > 9 && b < 97 && !near(occupied, a, b, 9, 3.6) &&
          !near(captions, a, b, 21, 4.4) && !near(names, a, b, 15, 3.3);
      });
      if (label.hidden === !!spot) label.hidden = !spot;
      if (spot) {
        if (label.className !== spot[2]) label.className = spot[2];
        names.push([x + spot[0], y + spot[1]]);
      }
    }
  }

  function locate() {
    const { feet, yaw } = ctx.walker;
    const x = 100 * xAt(feet.x) / width, y = 100 * zAt(feet.z) / height;
    player.style.left = percent(x, 100);
    player.style.top = percent(y, 100);
    player.style.setProperty('--st-yaw', (Math.PI - yaw) + 'rad');
    let nearest = 0, best = Infinity;
    stops.forEach((site, i) => {
      const distance = Math.hypot(feet.x - site.x, feet.z - site.z);
      if (distance < best) { best = distance; nearest = i; }
      const here = distance <= site.r + (ctx.site === site.id ? 12 : 0);
      const pin = pins[i], [px,py] = labels[site.id];
      pin.querySelector('.st-distance').textContent = here ? 'Here' : Math.round(distance) + ' m';
      // The player's position is exact. Give the caption just enough room
      // below it. Bellbridge moves north to stay clear of the inn.
      const nearby = Math.abs(x-px) < 15 && Math.abs(y-py) < 5.4;
      const above = nearby && site.id === 'bellbridge';
      const offset = nearby && !above ? y + 5.9 - py : 0;
      if (friend) captions[i] = [px, above ? py - 20 : py + offset];
      pin.classList.toggle('st-above', above);
      pin.style.top = (py + offset) + '%';
      pin.style.setProperty('--lift', 'calc(' + (offset * .9) + ' * var(--u))');
      if (here) pin.setAttribute('aria-current', 'location');
      else pin.removeAttribute('aria-current');
    });
    if (friend) {
      locateFriends(x, y);
      friendTimer = setInterval(() => locateFriends(x, y), 100);
    }
    switchMap?.classList.toggle('st-shift', Math.abs(x-50) < 15 && y > 89);
    note.textContent = '';
    return pins[nearest];
  }

  function choose(button, focus = false, quiet = false) {
    if (!button) return;
    if (selected !== button) {
      if (!quiet) hear('move');
      selected?.classList.remove('st-active');
      selected = button;
      button.classList.add('st-active');
      if (note) note.textContent = '';
    }
    if (focus && document.activeElement !== button) button.focus({ preventScroll: true });
  }

  function display(question, focus) {
    if (book) {
      book.inert = question;
      book.classList.toggle('st-dim', question);
    }
    if (confirm) confirm.hidden = !question;
    el.setAttribute('aria-labelledby', question ? 'st-question' : 'st-heading');
    if (question) el.setAttribute('aria-describedby', 'st-warning');
    else el.removeAttribute('aria-describedby');
    device();
    choose(question ? stay : focus, true, true);
  }

  function leave() {
    hear('back');
    if (asking() && ctx) display(false, switchMap);
    else {
      back();
      if (!root.classList.contains('gone')) root.querySelector('.list button.at')?.focus({ preventScroll: true });
    }
  }

  function activate(button) {
    if (!button) return;
    if (button === close || button === stay) return leave();
    if (button === switchMap) {
      hear('choose');
      display(true);
    } else if (button === go) {
      hear('choose');
      onSwitch?.();
      location.assign(otherMap(Boolean(ctx)));
    } else if (button?.dataset.stop) {
      if (ctx.travel(button.dataset.stop)) { onTravel?.(button.dataset.stop); resume(); }
      else {
        hear('back');
        note.textContent = 'No clear landing here. Choose another place.';
      }
    }
  }

  // A pad moves through physical space, independent of the DOM tab order.
  function step(items, dx, dy) {
    if (asking()) return selected === stay ? go : stay;
    if (!items.includes(selected)) return pins[0];
    const xy = b => b === switchMap ? [50,94] : labels[b.dataset.stop];
    const [x,y] = xy(selected);
    let next = selected, best = Infinity;
    for (const item of items) {
      const [a,b] = xy(item), u = a-x, v = b-y;
      const forward = u*dx + v*dy, side = Math.abs(u*dy - v*dx);
      if (forward < 1 || side > forward*1.75) continue;
      const score = forward + side*side / forward * 1.6;
      if (score < best) { next = item; best = score; }
    }
    return next;
  }

  const action = target => target.closest('button');
  el.addEventListener('mousemove', e => {
    e.stopPropagation();
    choose(action(e.target));
  });
  el.addEventListener('focusin', e => choose(action(e.target)));
  el.addEventListener('click', e => {
    e.stopPropagation();
    const button = action(e.target);
    if (!button) return;
    choose(button, false, true);
    activate(button);
  });

  return {
    show() {
      if (!el.hidden) { device(); return; }
      root.classList.add('st-open');
      onOpen?.();
      el.hidden = false;
      display(!ctx, ctx ? locate() : null);
    },
    hide() {
      if (friend) clearInterval(friendTimer);
      root.classList.remove('st-open');
      el.hidden = true;
      selected?.classList.remove('st-active');
      selected = null;
    },
    key(e) {
      if (el.hidden || e.altKey || e.metaKey || e.ctrlKey) return false;
      const c = e.code;
      if (c === 'Escape' || c === 'Backspace') {
        if (!e.repeat) leave();
      } else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') {
        if (!e.repeat) activate(selected);
      } else {
        const items = choices();
        const dx = ['ArrowLeft','KeyA'].includes(c) ? -1 : ['ArrowRight','KeyD'].includes(c) ? 1 : 0;
        const dy = ['ArrowUp','KeyW'].includes(c) ? -1 : ['ArrowDown','KeyS'].includes(c) ? 1 : 0;
        if (dx || dy) choose(step(items, dx, dy), true);
        else if (c === 'Tab') {
          items.push(close);
          choose(items[(items.indexOf(selected) + (e.shiftKey ? -1 : 1) + items.length) % items.length], true);
        } else if (c === 'Home' || c === 'End') choose(c === 'Home' ? items[0] : items.at(-1), true);
        else return false;
      }
      return true;
    },
  };
}
