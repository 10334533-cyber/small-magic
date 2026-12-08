// Controllers: which kind one is, and the marks its buttons are shown by. A button is named by where it is, not by
// what is printed on it (south, east, west, north: the four on the right; l1, r1: the shoulders; l2, r2: the
// triggers; l3, r3: the sticks pressed; start; ls, rs: the sticks; dpad), and drawn as the pad in hand has it: a
// PlayStation pad's cross, circle, square and triangle, or another pad's A, B, X and Y.
// The marks are flat and of the game's one gold (styles: `.pb` in index.html); they take their size from the text
// they stand in.
const SHAPES = {
  south: '<path d="M5.2 5.2 L14.8 14.8 M14.8 5.2 L5.2 14.8"/>',
  east: '<circle cx="10" cy="10" r="5.4"/>',
  west: '<rect x="5" y="5" width="10" height="10"/>',
  north: '<path d="M10 4.2 L15.8 14.6 H4.2 Z"/>',
};
const NAMES = {
  ps: { l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', l3: 'L3', r3: 'R3', select: 'Share', start: 'Options', ls: 'Left stick', rs: 'Right stick', dpad: 'D-pad', dup: '↑', ddown: '↓', dleft: '←', dright: '→', dud: '↑↓', dlr: '←→' },
  xbox: { south: 'A', east: 'B', west: 'X', north: 'Y', l1: 'LB', r1: 'RB', l2: 'LT', r2: 'RT', l3: 'LS', r3: 'RS', select: 'View', start: 'Menu', ls: 'Left stick', rs: 'Right stick', dpad: 'D-pad', dup: '↑', ddown: '↓', dleft: '←', dright: '→', dud: '↑↓', dlr: '←→' },
  switch: { south: 'B', east: 'A', west: 'Y', north: 'X', l1: 'L', r1: 'R', l2: 'ZL', r2: 'ZR', l3: 'LS', r3: 'RS', select: '−', start: '+', ls: 'Left stick', rs: 'Right stick', dpad: 'D-pad', dup: '↑', ddown: '↓', dleft: '←', dright: '→', dud: '↑↓', dlr: '←→' },
};
export const KINDS = [['auto', 'by the controller'], ['ps', 'PlayStation'], ['xbox', 'Xbox'], ['switch', 'Nintendo']];

export function kindOf(id = '') {
  if (/054c|playstation|dualshock|dualsense|wireless controller|ps[345]/i.test(id)) return 'ps';
  if (/057e|nintendo|pro controller|joy-?con|switch/i.test(id)) return 'switch';
  return 'xbox';
}

export function glyph(kind, button) {
  const k = kind === 'ps' || kind === 'switch' ? kind : 'xbox';
  if (k === 'ps' && SHAPES[button]) return `<span class="pb pbr"><svg viewBox="0 0 20 20">${SHAPES[button]}</svg></span>`;
  const name = NAMES[k][button] ?? button;
  if (['south', 'east', 'west', 'north'].includes(button)) return `<span class="pb pbr" data-keep>${name}</span>`;
  if (['ls', 'rs', 'dpad', 'start', 'select'].includes(button)) return `<span class="pb word">${name}</span>`;
  return `<span class="pb pill" data-keep>${name}</span>`;
}

let activeIndex = -1, rumbleAt = -1e9;

export function padActive(p) {
  if (!p || !p.connected) return { any: false, tilt: 0 };
  const any = Boolean(p.buttons?.some((b, i) => i !== 16 && (b.pressed || b.value > 0.4)));
  const axes = p.axes ?? [];
  const tilt = axes.length ? Math.max(...axes.slice(0, 4).map(Math.abs)) : 0;
  return { any, tilt };
}

export function padNow() {
  const list = [...(navigator.getGamepads?.() ?? [])];
  for (let i = 0; i < list.length; i++) {
    const p = list[i];
    if (!p || !p.connected) continue;
    const { any, tilt } = padActive(p);
    if (any || tilt > 0.35) { activeIndex = p.index ?? i; return p; }
  }
  const kept = activeIndex >= 0 ? list.find((p, i) => p && p.connected && (p.index ?? i) === activeIndex) : null;
  if (kept) return kept;
  return list.find((p) => p && p.connected && p.mapping === 'standard') ?? list.find((p) => p && p.connected) ?? null;
}

export function rumble(strong = 0.4, weak = 0.2, duration = 90, enabled = true) {
  if (!enabled) return;
  const now = performance.now();
  if (now - rumbleAt < 45) return;
  const act = padNow()?.vibrationActuator;
  if (!act?.playEffect) return;
  rumbleAt = now;
  act.playEffect('dual-rumble', { duration, strongMagnitude: Math.max(0, Math.min(1, strong)), weakMagnitude: Math.max(0, Math.min(1, weak)) })?.catch?.(() => {});
}

export const lastDevice = () => { try { return sessionStorage.getItem('grimoire.device'); } catch { return null; } };
export const setLastDevice = (d) => { try { if (d) sessionStorage.setItem('grimoire.device', d); } catch {} };

export function createPadMenu({ menu, root, onUse, onCancelListening, canStart, onStart } = {}) {
  const was = { y: 0, x: 0, yt: 0, xt: 0, south: false, east: false, l1: false, r1: false, start: false, last: performance.now() };
  return {
    step(pad, { listening = false, inMenu = Boolean(menu?.shown) } = {}) {
      const now = performance.now(), dt = Math.min(0.05, Math.max(0, (now - was.last) / 1000));
      was.last = now;
      if (!pad) {
        was.y = 0; was.x = 0; was.yt = 0; was.xt = 0;
        was.south = false; was.east = false; was.l1 = false; was.r1 = false; was.start = false;
        return;
      }
      const { any, tilt } = padActive(pad);
      let wakeRedraw = false;
      if (!listening && (any || tilt > 0.5)) wakeRedraw = Boolean(onUse?.(pad));
      const down = (i) => Boolean(pad.buttons?.[i]?.pressed);
      const south = down(0), east = down(1), l1 = down(4), r1 = down(5), start = down(9);
      const ay = pad.axes?.[1] ?? 0, ax = pad.axes?.[0] ?? 0, ry = pad.axes?.[3] ?? 0;
      const y = down(12) || ay < -0.6 ? -1 : down(13) || ay > 0.6 ? 1 : 0;
      const x = down(14) || ax < -0.6 ? -1 : down(15) || ax > 0.6 ? 1 : 0;
      if (inMenu) {
        const body = root?.querySelector('.body');
        if (!listening) {
          const singleChoice = root && root.querySelectorAll('.list button:not([disabled])').length <= 1 && body && body.scrollHeight > body.clientHeight + 1;
          const nudgeY = (way) => {
            if (singleChoice) body.scrollTop += way * 90;
            else menu?.key({ code: way < 0 ? 'ArrowUp' : 'ArrowDown', repeat: false });
          };
          if (y !== was.y) { was.yt = 0; if (y) nudgeY(y); }
          else if (y) { was.yt += dt; if (was.yt > 0.42) { was.yt -= 0.13; nudgeY(y); } }
          if (x !== was.x) { was.xt = 0; if (x) menu?.key({ code: x < 0 ? 'ArrowLeft' : 'ArrowRight', repeat: false }); }
          else if (x) { was.xt += dt; if (was.xt > 0.38) { was.xt -= 0.1; menu?.key({ code: x < 0 ? 'ArrowLeft' : 'ArrowRight', repeat: false }); } }
          if (Math.abs(ry) > 0.2 && body) body.scrollTop += ry * Math.abs(ry) * 560 * dt;
          if (l1 && !was.l1 && body) body.scrollTop -= Math.max(80, body.clientHeight * 0.65);
          if (r1 && !was.r1 && body) body.scrollTop += Math.max(80, body.clientHeight * 0.65);
          if (!wakeRedraw && south && !was.south) menu?.key({ code: 'Enter', repeat: false });
        }
        if (east && !was.east) {
          if (listening) onCancelListening?.();
          else menu?.key({ code: 'Escape', repeat: false });
        }
        if (!listening && start && !was.start && canStart?.()) onStart?.(true);
      } else if (start && !was.start && canStart?.()) {
        onStart?.(false);
      }
      was.y = y; was.x = x; was.south = south; was.east = east; was.l1 = l1; was.r1 = r1; was.start = start;
    },
  };
}
