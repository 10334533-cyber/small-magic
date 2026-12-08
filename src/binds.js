const STORAGE = 'grimoire.binds';
const groups = {
  Movement: [
    ['forward', 'Move forward', 'KeyW'], ['back', 'Move back', 'KeyS'], ['left', 'Move left', 'KeyA'], ['right', 'Move right', 'KeyD'],
    ['jump', 'Jump', 'Space'], ['dash', 'Dash / Sprint', 'ShiftLeft'], ['dive', 'Dash down', 'ControlLeft'], ['walk', 'Walk', 'AltLeft'],
  ],
  'Combat & camera': [
    ['cast', 'Cast spell', 'Mouse0'], ['altCast', 'Secondary cast', 'Mouse2'], ['lock', 'Lock on enemy', 'Mouse1'],
    ['book', 'Spell book', 'Tab'], ['view', 'Change camera view', 'KeyV'],
  ],
  Shortcuts: [
    ['pause', 'Pause', 'KeyP'], ['reset', 'Reset map', 'KeyR'], ['mute', 'Mute sound', 'KeyM'], ['hint', 'Hide controls hint', 'KeyH'],
    ['rival', 'Toggle rival', 'KeyN'], ['dummy', 'Toggle dummy / rival', 'KeyB'], ['perf', 'Performance display', 'F3'],
  ],
  'Spell bar': [
    ...Array.from({ length: 9 }, (_, i) => [`slot${i + 1}`, `Spell slot ${i + 1}`, `Digit${i + 1}`]),
    ['ally', 'Mahoraga (ally)', 'Digit0'], ['burden', 'Shared Burden', 'Minus'],
  ],
};
export const ACTIONS = Object.entries(groups).flatMap(([group, rows]) => rows.map(([id, text, code]) => ({ group, id, text, code })));
const defaults = new Map(ACTIONS.map(({ id, code }) => [id, code]));
const slots = ACTIONS.filter(({ id }) => id.startsWith('slot')).map(({ id }) => id);
const forbidden = new Set(['Escape', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight', 'F11', 'F12']);
const valid = (code) => typeof code === 'string' && code.trim() !== '' && !forbidden.has(code) && code !== 'Unidentified';
const secondary = { forward: 'ArrowUp', back: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', dash: 'ShiftRight', dive: 'ControlRight', walk: 'AltRight', altCast: 'KeyF' };
const mouse = /^(Mouse[0-4])$/;
const translated = { Mouse0: 'Left button', Mouse1: 'Middle button', Mouse2: 'Right button', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', Space: 'Space' };
const compact = { Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Mouse3: 'M4', Mouse4: 'M5' };
const named = { ShiftLeft: 'Shift', ShiftRight: 'R-Shift', AltLeft: 'Alt', AltRight: 'R-Alt', ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl', Tab: 'Tab', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
const locale = globalThis.navigator?.language ?? '';
const azerty = /^fr/i.test(locale) ? { KeyW: 'Z', KeyA: 'Q', KeyQ: 'A', KeyZ: 'W', KeyM: ',', Semicolon: 'M' } : {};
const minus = /^fr/i.test(locale) ? ')' : /^de/i.test(locale) ? 'ß' : /^es/i.test(locale) ? "'" : '-';
const layout = new Map(), learned = new Map(), listeners = new Set();
const notify = () => { for (const fn of listeners) fn(); };
const getLayout = async () => {
  try {
    const keys = await globalThis.navigator?.keyboard?.getLayoutMap?.();
    if (!keys) return;
    for (const [code, key] of keys) if (key.length === 1 && key.trim()) layout.set(code, key);
    notify();
  } catch {}
};
const current = new Map(defaults);
const owners = new Map(ACTIONS.map(({ id, code }) => [code, id]));
let keyboard;
const assign = (id, code) => {
  if (!defaults.has(id) || !valid(code)) return false;
  const previous = current.get(id);
  if (code === previous) return true;
  const other = owners.get(code);
  owners.delete(previous);
  if (other) { current.set(other, previous); owners.set(previous, other); }
  current.set(id, code);
  owners.set(code, id);
  return true;
};
try {
  const saved = JSON.parse(localStorage.getItem(STORAGE) ?? '{}');
  for (const { id } of ACTIONS) if (Object.hasOwn(saved ?? {}, id)) assign(id, saved[id]);
} catch {}
const indexKeyboard = () => { keyboard = new Set([...owners.keys()].filter((code) => !mouse.test(code))); };
indexKeyboard();
const overrides = () => Object.fromEntries([...current].filter(([id, code]) => defaults.get(id) !== code));
const save = () => {
  indexKeyboard();
  try { localStorage.setItem(STORAGE, JSON.stringify(overrides())); } catch {}
  notify();
};
const labelInfo = (code) => {
  if (Object.hasOwn(translated, code)) return { text: translated[code], translatable: true };
  const digit = /^Digit([0-9])$/.exec(code), numpad = /^Numpad([0-9])$/.exec(code);
  const key = learned.get(code) ?? layout.get(code);
  const text = digit?.[1] ?? (numpad ? `Num ${numpad[1]}` : undefined) ?? (Object.hasOwn(named, code) ? named[code] : undefined)
    ?? (key ? (key === 'ß' ? key : key.toUpperCase()) : undefined) ?? (Object.hasOwn(azerty, code) ? azerty[code] : undefined)
    ?? (code === 'Minus' ? minus : code.replace(/^Key([A-Z])$/, '$1'));
  return { text, translatable: false };
};
export const binds = {
  get: (id) => current.get(id),
  set(id, code) { if (!assign(id, code)) return false; save(); return true; },
  resetAll() { for (const { id, code } of ACTIONS) assign(id, code); save(); },
  isDefault: () => ACTIONS.every(({ id, code }) => current.get(id) === code),
  isBound: (code) => owners.get(code) ?? null,
  matches: (id, code) => current.has(id) && (current.get(id) === code || (Boolean(code) && code === secondary[id] && current.get(id) === defaults.get(id) && !owners.has(code))),
  slotIndex: (code) => slots.indexOf(owners.get(code)),
  slotCodes: () => slots.map((id) => current.get(id)),
  boundKeyboardCodes: () => keyboard,
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  learn(e) {
    const { code, key } = e;
    if (!code || /^Digit[0-9]$/.test(code) || key?.length !== 1 || !key.trim() || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const before = labelInfo(code).text;
    learned.set(code, key);
    if (owners.has(code) && labelInfo(code).text !== before) notify();
  },
  labelInfo,
  shortLabel(id) { const code = current.get(id); return Object.hasOwn(compact, code) ? compact[code] : code ? labelInfo(code).text : ''; },
};
globalThis.addEventListener?.('keydown', binds.learn, { capture: true, passive: true });
const blockNavMouse = (e) => { if (e.button === 3 || e.button === 4) e.preventDefault(); };
for (const type of ['mousedown', 'mouseup', 'auxclick']) globalThis.addEventListener?.(type, blockNavMouse, true);
void getLayout();

export const escapeKeyLabel = (label) => String(label).replace(/[<>&"']/g, (char) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[char]));

export function createControlsUI({ menu, hear = () => {} }) {
  let listening = null;
  const keyLabel = (id) => labelInfo(binds.get(id));
  const cancel = (redraw = true) => {
    if (!listening) return;
    listening = null;
    removeEventListener('keydown', key, true);
    removeEventListener('mousedown', click, true);
    removeEventListener('contextmenu', context, true);
    menu.setListening(null);
    if (redraw) menu.draw();
  };
  const stop = (e) => { e.preventDefault(); e.stopImmediatePropagation(); };
  const swallow = (type, btn) => {
    const fn = (event) => {
      if (btn !== null && event.button !== btn) return;
      stop(event);
      removeEventListener(type, fn, true);
    };
    addEventListener(type, fn, true);
    setTimeout(() => removeEventListener(type, fn, true), 1000);
  };
  const accept = (code) => {
    const id = listening;
    cancel(false);
    binds.set(id, code);
    hear('choose');
    menu.draw();
  };
  function key(e) {
    stop(e);
    if (e.code === 'Escape') cancel();
    else if (!e.repeat && valid(e.code)) accept(e.code);
  }
  function click(e) {
    const target = e.target.closest?.(':is(#launch, #lobby) button, :is(#launch, #lobby) .up, #lang');
    if (e.button === 0 && target && target.dataset.bind !== listening) {
      const cap = document.querySelector(':is(#launch, #lobby) .bind-row.listening .kcap');
      const label = keyLabel(listening);
      cancel(false);
      if (cap) { cap.parentElement.classList.remove('listening'); cap.toggleAttribute('data-keep', !label.translatable); cap.textContent = label.text; }
      return;
    }
    if (e.button < 0 || e.button > 4) return;
    stop(e);
    accept(`Mouse${e.button}`);
    if (e.button === 2) swallow('contextmenu', null);
    if (e.button >= 1) { swallow('mouseup', e.button); swallow('auxclick', e.button); }
  }
  function context(e) { stop(e); }
  return {
    get listening() { return listening !== null; },
    cancel,
    page: (pad = false) => ({
      title: 'Controls',
      text: '<p class="small">Click any action, then press a key or mouse button. Esc cancels.</p>',
      lines: [
        ...Object.entries(groups).flatMap(([heading, rows]) => [{ heading }, ...rows.map(([bind, text]) => {
          const label = keyLabel(bind);
          return { do: 'rebind', bind, text, keyHtml: escapeKeyLabel(label.text), keepKey: !label.translatable, listening: listening === bind };
        })]),
        { do: 'resetbinds', text: 'Reset to defaults', off: binds.isDefault() },
        pad && { do: 'padcontrols', text: 'Controller controls' },
        { do: 'back', text: 'Back' },
      ],
    }),
    act(l) {
      if (l.do === 'resetbinds') { binds.resetAll(); menu.draw(); return true; }
      if (l.do !== 'rebind') return false;
      listening = l.bind;
      menu.setListening(listening);
      addEventListener('keydown', key, true);
      addEventListener('mousedown', click, true);
      addEventListener('contextmenu', context, true);
      menu.draw();
      return true;
    },
  };
}
