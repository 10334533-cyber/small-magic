// Touch controls. Spell choices always go through the gameplay selector;
// Touch shortcuts have their own saved slots, separate from keyboard bindings.
import { SPELLS } from './spells.js';
import './touch-menu.css';

const originalKey = 'small-magic.touch.spells.1';
const paths = {
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15 M15 6v15',
  reset: 'M4 5v6h6 M4 11a8 8 0 1 1 2.2 7.1',
  view: 'M2 12Q12 -2 22 12Q12 26 2 12Z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  pause: 'M8 5v14 M16 5v14',
  close: 'M5 5l14 14 M19 5L5 19',
  book: 'M12 6Q8 3 2 5v14q5-2 10 1 5-3 10-1V5q-6-2-10 1v14 M5 9q2-1 4 0 M5 13q2-1 4 0 M15 9q2-1 4 0 M15 13q2-1 4 0',
};

function shortcuts(spells, shortcutsKey, boss) {
  let saved;
  try { saved = JSON.parse(localStorage.getItem(shortcutsKey) ?? (boss ? null : localStorage.getItem(originalKey))); } catch { /* Private browsing. */ }
  const index = key => SPELLS.findIndex(s => s.key === key);
  const list = Array.isArray(saved) ? saved.map(index) : [];
  if (boss) return [...new Set([...list, ...spells.bar, ...SPELLS.map((_, i) => i)])].filter(i => SPELLS[i]).slice(0, 6);
  const starters = ['explosion', 'zenith', 'nadir'].map(index);
  const first = [...new Set([...list, ...spells.bar].filter(i => SPELLS[i]))].slice(0, 3);
  const keys = new Set([...list, ...first, ...starters, ...spells.bar, ...SPELLS.map((_, i) => i)]);
  return [...keys].filter(i => SPELLS[i]).slice(0, 6);
}

function element(parent, tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  parent.appendChild(el);
  return el;
}

function button(parent, label, fn, action) {
  const b = element(parent, 'button', action ? 'tm-icon' : '');
  b.type = 'button';
  b.setAttribute('aria-label', label);
  if (action) {
    b.dataset.action = action;
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[action]}"/></svg>`;
  }
  b.addEventListener('click', fn);
  return b;
}

function paint(b, s) {
  b.style.setProperty('--tm-color', s.colour);
  b.setAttribute('aria-label', s.name);
  const emblem = element(b, 'span', 'tm-medal', s.name[0]);
  const img = element(emblem, 'img');
  img.alt = ''; img.draggable = false; img.decoding = 'async';
  img.onerror = () => img.remove();
  img.src = `ui/${s.art}.webp`;
}

export function createTouchMenu({
  spells, domain, cleave, nadir, onSelect, onInterrupt, onMap, onPause, onReset, onView,
  boss, friendRole, guardHint, onAgain, onLeave, onCancelCast, canCancel, locked = () => false, getCharge,
}) {
  const root = element(document.body, 'div', 'tm-hud');
  root.hidden = true;
  root.classList.add('tm-expanded');
  // Don't let compatibility mouse events change input mode or grab pointer lock.
  for (const type of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'contextmenu']) {
    root.addEventListener(type, e => {
      if (type === 'contextmenu') e.preventDefault();
      e.stopPropagation();
    });
  }

  const shortcutsKey = originalKey + '.six' + (boss ? '.' + boss : '');
  // A shared room uses its own temporary kit. SPELLS already excludes
  // unsupported spells. Never read or replace the saved solo touch bar.
  const slots = friendRole ? spells.bar.slice(0, 6) : shortcuts(spells, shortcutsKey, boss);
  let end, retry;
  if (boss) {
    root.classList.add('tm-boss');
    end = element(root, 'div', 'tm-end');
    end.hidden = true;
    retry = button(end, 'Fight again', onAgain);
    button(end, 'Leave to the title', onLeave).textContent = 'Leave';
  }
  let active = 0, selected = -1, charge = -1, resetTimer;
  const actions = element(root, 'div', 'tm-actions');
  const bar = element(root, 'div', 'tm-bar');
  const title = element(bar, 'span', 'tm-name');
  const context = element(root, 'div', 'tm-context');
  const caption = element(context, 'span', 'tm-caption');
  const choices = element(context, 'div', 'tm-choices');
  const cancel = button(context, 'Cancel spell', () => onCancelCast?.(), 'close');
  const backdrop = element(root, 'div', 'tm-backdrop');
  backdrop.hidden = true;
  const panel = element(backdrop, 'div', 'tm-panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Spellbook');
  panel.setAttribute('aria-modal', 'true');
  const header = element(panel, 'div', 'tm-header');
  element(header, 'h2', null, 'Spellbook');
  const hint = element(header, 'span');
  button(header, 'Close spellbook', close, 'close');
  const grid = element(panel, 'div', 'tm-grid');

  // The choice must register while the Cast thumb is still down.
  for (const [i, name] of ['Slow', 'Fast'].entries()) {
    const b = button(choices, name, e => { if (!e.detail) domain?.choose(i); });
    b.textContent = name;
    b.addEventListener('pointerdown', e => { e.preventDefault(); domain?.choose(i); });
  }
  if (!boss) button(actions, 'Map', () => { close(); onInterrupt?.(); onMap(); }, 'map');
  button(actions, 'Change camera', () => { close(); onView(); }, 'view');
  const resetLabel = friendRole === 'host' ? 'Reset world for everyone' : 'Reset world';
  const reset = !boss && friendRole !== 'guest' && button(actions, resetLabel, () => {
    if (resetTimer) { close(); onInterrupt?.(); onReset(); return; }
    reset.classList.add('tm-confirm');
    reset.setAttribute('aria-label', friendRole === 'host' ? 'Tap again to reset for everyone' : 'Tap again to reset');
    title.dataset.reset = reset.getAttribute('aria-label');
    resetTimer = setTimeout(disarm, 2600);
  }, 'reset');
  button(actions, 'Pause', () => { close(); onInterrupt?.(); onPause(); }, 'pause');

  function disarm() {
    if (!resetTimer) return;
    clearTimeout(resetTimer);
    resetTimer = null;
    reset.classList.remove('tm-confirm');
    delete title.dataset.reset;
    reset.setAttribute('aria-label', resetLabel);
  }
  function close() {
    disarm();
    if (backdrop.hidden) return;
    backdrop.hidden = true;
    root.classList.remove('tm-reading');
  }
  function equip(i) {
    if (locked() || domain?.phase === 'choose') return;
    close();
    if (spells.selected === i) return;
    onInterrupt?.('select');
    onSelect(i);
    if (spells.selected === i) {
      // Replace only the active touch slot and leave other shortcuts intact.
      sync(i);
      if (friendRole) return;
      try { localStorage.setItem(shortcutsKey, JSON.stringify(slots.map(n => SPELLS[n].key))); } catch { /* Session only. */ }
    }
  }
  const quick = slots.map((_, slot) => button(bar, '', () => equip(slots[slot])));
  const waits = boss && quick.map(b => element(b, 'span', 'tm-wait'));
  const book = button(bar, 'Spellbook', () => {
    if (locked() || domain?.phase === 'choose') return;
    disarm();
    onInterrupt?.();
    if (!grid.childElementCount) {
      SPELLS.forEach((s, i) => {
        const b = button(grid, s.name, () => equip(i));
        b.dataset.spell = s.key;
        paint(b, s);
        element(b, 'span', 'tm-label', s.name);
      });
    }
    for (let i = 0; i < SPELLS.length; i++) {
      grid.children[i].setAttribute('aria-pressed', i === selected ? 'true' : 'false');
      grid.children[i].classList.toggle('tm-carried', slots.includes(i));
    }
    hint.textContent = `Tap a spell to replace ${SPELLS[selected].name}`;
    root.classList.add('tm-reading');
    backdrop.hidden = false;
    grid.scrollTop = 0;
  }, 'book');
  backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });

  function sync(i) {
    const slot = slots.indexOf(i);
    if (slot !== -1) active = slot;
    slots[active] = i;
    selected = i;
    charge = -1;
    title.textContent = SPELLS[i].name;
    quick.forEach((b, j) => {
      const s = SPELLS[slots[j]];
      if (b.dataset.quick !== s.key) {
        b.replaceChildren();
        b.dataset.quick = s.key;
        paint(b, s);
        if (boss) b.append(waits[j]);
      }
      b.style.removeProperty('--tm-fill');
      b.setAttribute('aria-pressed', active === j ? 'true' : 'false');
    });
  }

  function update(visible, progress, result) {
    if (root.hidden === Boolean(visible)) {
      root.hidden = !visible;
      document.documentElement.toggleAttribute('data-touch-menu', Boolean(visible));
      if (!visible) close();
    }
    if (!visible) return;
    if (boss) {
      if (root.classList.contains('tm-ended') !== Boolean(result)) {
        root.classList.toggle('tm-ended', Boolean(result));
        if (result) close();
      }
      const show = result === 'won' || result === 'fell';
      if (end.hidden === show) {
        end.hidden = !show;
        const label = result === 'won' ? 'Fight again' : 'Try again';
        retry.textContent = label;
        retry.setAttribute('aria-label', label);
      }
      if (result) return;
    }
    // If the player replaced all shortcuts last session, the initial
    // keyboard spell can sit outside the row. Restore the first touch choice
    // instead of evicting a saved favourite on every reload.
    if (selected === -1 && !slots.includes(spells.selected) && spells.selected === spells.bar[0] &&
        !new URLSearchParams(location.search).has('hand')) onSelect(slots[0]);
    if (selected !== spells.selected) sync(spells.selected);
    if (boss) {
      for (let j = 0; j < slots.length; j++) {
        const left = spells.waitOf(SPELLS[slots[j]].key);
        const label = left > 0 ? String(Math.ceil(left)) : '';
        if (waits[j].textContent !== label) waits[j].textContent = label;
      }
    }
    const shrine = domain?.phase === 'choose';
    const drawing = cleave?.phase === 'aim';
    const ask = nadir?.ask;
    const stop = Boolean(onCancelCast && (drawing || shrine || spells.spotting || canCancel?.()));
    const busy = Boolean(locked() || shrine);
    if (book.disabled !== busy) {
      book.disabled = busy;
      quick.forEach(b => { b.disabled = busy; });
      if (busy) close();
    }
    const tip = shrine ? 'Shrine' : drawing ? (cleave.laid ? 'Tap Cast to cut' : 'Drag Cast to cut')
      : ask === 'hold' ? 'Keep holding' : ask === 'let go' ? 'Release to dive' : ask === 'again' ? 'Tap Cast to dive'
      : stop ? 'Cancel' : guardHint?.() ? 'Tap Guard to parry · Hold to shield' : '';
    if (context.hidden !== !tip) context.hidden = !tip;
    if (tip) {
      if (caption.textContent !== tip) caption.textContent = tip;
      if (choices.hidden === shrine) choices.hidden = !shrine;
      if (cancel.hidden === stop) cancel.hidden = !stop;
    }
    const amount = progress ?? getCharge?.() ?? (spells.cast?.holding ? spells.cast.charge : 0);
    const next = Math.round(100 * Math.max(0, Math.min(1, amount || 0)));
    if (charge !== next) {
      charge = next;
      quick[active].style.setProperty('--tm-fill', `${next}%`);
    }
  }
  return { update, close, get open() { return !backdrop.hidden; } };
}
