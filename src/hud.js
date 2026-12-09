// What is drawn over the picture while they play: the spells, as a row of medallions at the top left.
// Each is a painted medallion (public/ui/1.webp to 9.webp, made with an image model in the style of the cover).
// The one in hand is larger and lit, its rim fills as the spell is gathered, and its name is written under the row.
// Under each picture is a plain medallion drawn here, a dark disc with a gold rim and the spell's emblem in line
// work: it is what is seen if a picture is missing.
const NS = 'http://www.w3.org/2000/svg';
const P = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
const TAU = Math.PI * 2;

// The emblems, in a square of 24 with its middle at 0, 0. Each is a list of paths; `fill` ones are filled in.
const EMBLEMS = {
  // a flame, and the heart of it
  fire: [
    { d: 'M0.4 -9.6 C4.6 -5.8 7.4 -2.6 7.4 2 A7.4 7.4 0 0 1 -7.4 2 C-7.4 -0.6 -6 -2.6 -4.4 -4.4 C-3.6 -2.6 -2.6 -1.6 -1.6 -1.2 C-0.2 -3.6 0.8 -6.4 0.4 -9.6 Z' },
    { d: 'M0.3 9.2 C-2.4 9.2 -3.6 7 -2.8 4.8 C-2.2 3.2 -0.6 2.4 0 0.4 C1.8 2.2 3.4 4 3.2 6.2 C3 8 1.8 9.2 0.3 9.2 Z', fill: true },
  ],
  // a snow crystal: six arms, each forked
  frost: [{ d: Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * TAU - Math.PI / 2; return `M0 0L${P(9.6, a)}M${P(5.6, a)}L${P(8.4, a - 0.36)}M${P(5.6, a)}L${P(8.4, a + 0.36)}M${P(2.8, a)}L${P(4.6, a - 0.5)}M${P(2.8, a)}L${P(4.6, a + 0.5)}`; }).join('') }],
  // three lines of moving air, two of them curling over
  // a cloth of space, drawn out and folded
  sky: [{ d: 'M-9.6 -6 C-4 -9.4 2 -2.4 9.6 -6.4 M-9.6 0 C-4 -3.4 2 3.6 9.6 -0.4 M-9.6 6 C-4 2.6 2 9.6 9.6 5.6' }, { d: 'M-4 -8 L-1 9 M3.6 -6 L5 8', thin: true }],
  wind: [{ d: 'M-9.4 -3.4 H2.6 A3.1 3.1 0 1 0 -0.5 -6.5 M-9.4 1 H6.2 A3.3 3.3 0 1 1 2.9 4.3 M-9.4 5.4 H-1.6' }],
  // a shoot with two leaves
  growth: [
    { d: 'M0 9.6 C0 5 0 2 0.4 -1.4' },
    { d: 'M0.2 3.4 C-5.4 3.6 -8.6 0.4 -8.8 -4.6 C-3.8 -4.8 -0.2 -1.6 0.2 3.4 Z' },
    { d: 'M0.4 -1.2 C0.4 -6.2 3.6 -9.4 8.8 -9.6 C8.8 -4.4 5.6 -1.2 0.4 -1.2 Z' },
  ],
  // a burst: eight rays, long and short by turns, round a bright middle
  explosion: [
    { d: Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * TAU - Math.PI / 2; return `M${P(4.4, a)}L${P(k % 2 ? 7.4 : 10, a)}`; }).join('') },
    { d: 'M0 -2.4 A2.4 2.4 0 1 1 0 2.4 A2.4 2.4 0 1 1 0 -2.4 Z', fill: true },
  ],
  // a dark ball with a ring of light round it, tipped
  singularity: [
    { d: 'M-9.8 2.2 C-8.6 -1.6 -3.2 -4.6 2.6 -5.2 C7.4 -5.6 10.2 -4 9.8 -2.2', thin: true },
    { d: 'M0 -4.6 A4.6 4.6 0 1 1 0 4.6 A4.6 4.6 0 1 1 0 -4.6 Z', dark: true },
    { d: 'M9.8 -2.2 C8.6 1.6 3.2 4.6 -2.6 5.2 C-7.4 5.6 -10.2 4 -9.8 2.2' },
  ],
  // an hourglass, with the sand that has run
  time: [
    { d: 'M-6.4 -9 H6.4 M-6.4 9 H6.4 M-5 -9 C-5 -3.4 -1.2 -1.6 0 0 C1.2 -1.6 5 -3.4 5 -9 M-5 9 C-5 3.4 -1.2 1.6 0 0 C1.2 1.6 5 3.4 5 9' },
    { d: 'M-3.4 8 Q0 2.6 3.4 8 Z', fill: true },
  ],
  // a cut across the disc: one thin line, tapering to points, and the disc moved a little along it
  cleave: [{ d: 'M-10.4 7.4 L10.4 -7.4', thin: true }, { d: 'M-8.6 5.2 Q0 0.6 8.6 -5.8 Q0 -0.6 -8.6 5.2 Z', fill: true }],
  // (Mahoraga's: the eight-handled wheel)
  mahoraga: [{ d: 'M6 0 A6 6 0 1 0 -6 0 A6 6 0 1 0 6 0 Z', thin: true }, { d: 'M2.20 0.00 L9.20 0.00 M1.56 1.56 L6.51 6.51 M0.00 2.20 L0.00 9.20 M-1.56 1.56 L-6.51 6.51 M-2.20 0.00 L-9.20 0.00 M-1.56 -1.56 L-6.51 -6.51 M-0.00 -2.20 L-0.00 -9.20 M1.56 -1.56 L6.51 -6.51', thin: true }, { d: 'M12.10 0.00 A1.5 1.5 0 1 0 9.10 0.00 A1.5 1.5 0 1 0 12.10 0.00 Z M9.00 7.50 A1.5 1.5 0 1 0 6.00 7.50 A1.5 1.5 0 1 0 9.00 7.50 Z M1.50 10.60 A1.5 1.5 0 1 0 -1.50 10.60 A1.5 1.5 0 1 0 1.50 10.60 Z M-6.00 7.50 A1.5 1.5 0 1 0 -9.00 7.50 A1.5 1.5 0 1 0 -6.00 7.50 Z M-9.10 0.00 A1.5 1.5 0 1 0 -12.10 0.00 A1.5 1.5 0 1 0 -9.10 0.00 Z M-6.00 -7.50 A1.5 1.5 0 1 0 -9.00 -7.50 A1.5 1.5 0 1 0 -6.00 -7.50 Z M1.50 -10.60 A1.5 1.5 0 1 0 -1.50 -10.60 A1.5 1.5 0 1 0 1.50 -10.60 Z M9.00 -7.50 A1.5 1.5 0 1 0 6.00 -7.50 A1.5 1.5 0 1 0 9.00 -7.50 Z', fill: true }, { d: 'M2 0 A2 2 0 1 0 -2 0 A2 2 0 1 0 2 0 Z', fill: true }],
  // (his wheel carried for him: the wheel, over the head and shoulders of whoever carries it)
  burden: [
    { d: 'M3.6 -5.2 A3.6 3.6 0 1 0 -3.6 -5.2 A3.6 3.6 0 1 0 3.6 -5.2 Z', thin: true },
    { d: Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * TAU, c = Math.cos(a), n = Math.sin(a); return `M${(1.2 * c).toFixed(2)} ${(-5.2 + 1.2 * n).toFixed(2)}L${(5.7 * c).toFixed(2)} ${(-5.2 + 5.7 * n).toFixed(2)}`; }).join(''), thin: true },
    { d: 'M0 1.7 A2.3 2.3 0 1 0 0.01 1.7 Z', fill: true },
    { d: 'M-7.4 11 C-7.4 7.7 -4 6.7 0 6.7 C4 6.7 7.4 7.7 7.4 11' },
  ],
  // (Lize's: a flame, and a smaller one in it)
  lize: [{ d: 'M0.0 -9.4 C3.2 -5.6 6.6 -2.8 6.6 2.2 C6.6 6.2 3.7 9.0 0.0 9.0 C-3.7 9.0 -6.6 6.2 -6.6 2.2 C-6.6 -0.4 -5.2 -2.4 -3.6 -4.0 C-3.4 -2.2 -2.6 -1.0 -1.4 -0.4 C-1.8 -3.8 -1.2 -6.8 0.0 -9.4 Z', fill: true }, { d: 'M0.0 0.6 C1.7 2.2 2.7 3.6 2.7 5.2 C2.7 6.9 1.5 8.0 0.0 8.0 C-1.5 8.0 -2.7 6.9 -2.7 5.2 C-2.7 3.6 -1.7 2.2 0.0 0.6 Z', thin: true }],
  // (the king's: his crown, and a stone over each of its points)
  // (the Penitent's: a ring of cane, thorns standing out of it, and a rose in it)
  briar: [{ d: 'M0 -8.2 A8.2 8.2 0 1 0 0.01 -8.2 Z M0 -6.4 A6.4 6.4 0 1 1 -0.01 -6.4 Z', fill: true }, { d: 'M0 -8 L1.2 -12 L2.4 -7.6 Z M7 -4.2 L11 -5.4 L7.8 -2.2 Z M8 2 L11.6 4.2 L7.2 4.2 Z M2.6 7.6 L3 11.8 L0.4 8.2 Z M-4 7.2 L-6.6 10.6 L-5.8 6 Z M-8 1.6 L-12 1.4 L-8.2 -0.8 Z M-6.2 -5.2 L-9.4 -8 L-4.8 -6.6 Z', fill: true }, { d: 'M0 -3 A3 3 0 1 0 0.01 -3 Z', fill: true }],
  // (Carmilla's: a drop of blood, and a crown of three thorns over it)
  carmilla: [{ d: 'M0 -3.4 C3.4 0.8 5.8 3.2 5.8 6.0 C5.8 9.2 3.2 11.2 0 11.2 C-3.2 11.2 -5.8 9.2 -5.8 6.0 C-5.8 3.2 -3.4 0.8 0 -3.4 Z', fill: true }, { d: 'M-7 -5.4 L-4.6 -11 L-2.4 -5.4 Z M-2 -6 L0 -12.4 L2 -6 Z M2.4 -5.4 L4.6 -11 L7 -5.4 Z', fill: true }],
  king: [{ d: 'M-8.6 5.4 L-9.6 -5.2 L-4.8 0.4 L0 -8.4 L4.8 0.4 L9.6 -5.2 L8.6 5.4 Z', fill: true }, { d: 'M-8.6 8.4 H8.6', thin: true }, { d: 'M-9.6 -7.6 A1.2 1.2 0 1 0 -9.6 -5.2 A1.2 1.2 0 1 0 -9.6 -7.6 Z M0 -10.8 A1.2 1.2 0 1 0 0 -8.4 A1.2 1.2 0 1 0 0 -10.8 Z M9.6 -7.6 A1.2 1.2 0 1 0 9.6 -5.2 A1.2 1.2 0 1 0 9.6 -7.6 Z', fill: true }],
  // pillars of rock out of the ground
  earth: [{ d: 'M-9.6 8.4 H9.6' }, { d: 'M-6.6 8.4 L-5.8 -0.6 L-3.6 -2.8 L-2.6 8.4 Z M-1.6 8.4 L-1 -6.8 L1.4 -9.2 L2.4 8.4 Z M3.4 8.4 L4.2 0.6 L6.2 -1.4 L6.8 8.4 Z', fill: true }],
  // a dark bead, and all of it drawn in to it
  limitless: [{ d: 'M9 0 A9 9 0 1 0 -9 0 A9 9 0 1 0 9 0 Z', thin: true }, { d: 'M1.4 0 A4.6 4.6 0 1 0 -7.8 0 A4.6 4.6 0 1 0 1.4 0 Z' }, { d: 'M7.8 0 A4.6 4.6 0 1 0 -1.4 0 A4.6 4.6 0 1 0 7.8 0 Z' }, { d: 'M1.2 0 A1.2 1.2 0 1 0 -1.2 0 A1.2 1.2 0 1 0 1.2 0 Z', full: true }],
  blue: [{ d: 'M9.00 0.00 Q3.73 4.70 -0.11 3.60 M0.00 9.00 Q-4.70 3.73 -3.60 -0.11 M-9.00 0.00 Q-3.73 -4.70 0.11 -3.60 M-0.00 -9.00 Q4.70 -3.73 3.60 0.11', thin: true }, { d: 'M3.2 0 A3.2 3.2 0 1 0 -3.2 0 A3.2 3.2 0 1 0 3.2 0 Z', dark: true }],
  // a red light, and all of it thrown off
  red: [{ d: 'M4.60 0.00 L9.60 0.00 M3.25 3.25 L6.79 6.79 M0.00 4.60 L0.00 9.60 M-3.25 3.25 L-6.79 6.79 M-4.60 0.00 L-9.60 0.00 M-3.25 -3.25 L-6.79 -6.79 M-0.00 -4.60 L-0.00 -9.60 M3.25 -3.25 L6.79 -6.79' }, { d: 'M3.4 0 A3.4 3.4 0 1 0 -3.4 0 A3.4 3.4 0 1 0 3.4 0 Z', fill: true }],
  // two lights, one blue and one red, overlapping, and where they overlap a third
  purple: [
    { d: 'M-3 -6.6 A6.6 6.6 0 1 0 -3 6.6 A6.6 6.6 0 1 0 -3 -6.6 Z', thin: true },
    { d: 'M3 -6.6 A6.6 6.6 0 1 0 3 6.6 A6.6 6.6 0 1 0 3 -6.6 Z', thin: true },
    { d: 'M0 -5.9 A6.6 6.6 0 0 1 0 5.9 A6.6 6.6 0 0 1 0 -5.9 Z', fill: true },
  ],
  // a dome over the ground, and a cut across it
  domain: [
    { d: 'M-9.4 5.4 H9.4 M-7.6 5.4 A7.6 7.6 0 0 1 7.6 5.4' },
    { d: 'M-5.6 -1.6 L5.8 2.2', thin: true },
    { d: 'M-4.4 3.6 L3.8 -5', thin: true },
  ],
  // hexagons of light, fitted together
  barrier: [
    { d: 'M0 -9 L3.5 -7 L3.5 -3 L0 -1 L-3.5 -3 L-3.5 -7 Z M-3.5 -3 L-3.5 1 L-7 3 L-10.5 1 L-10.5 -3 L-7 -5 M3.5 -3 L7 -5 L10.5 -3 L10.5 1 L7 3 L3.5 1 Z M-3.5 1 L0 -1 L3.5 1 L3.5 5 L0 7 L-3.5 5 Z' },
    { d: 'M0 -7.4 L2.2 -6.1 L2.2 -3.9 L0 -2.6 L-2.2 -3.9 L-2.2 -6.1 Z', fill: true },
  ],
  // a circle, and the beam it looses
  zoltraak: [
    { d: 'M-4.6 -6 A4.6 4.6 0 1 1 -4.6 3.2 A4.6 4.6 0 1 1 -4.6 -6 Z', thin: true },
    { d: 'M-4.6 -3.6 L-3.2 -1.4 L-4.6 0.8 L-6 -1.4 Z', fill: true },
    { d: 'M-0.4 -1.4 L10.4 -1.4' },
  ],
  // the melee's (melee.js): a fist and the ring of its second impact; a bolt, black and red; a thrust and its speed;
  // a whirl; three links of a chain
  divergent: [
    { d: 'M-5 -3 H3.6 A2 2 0 0 1 5.6 -1 V4 A3 3 0 0 1 2.6 7 H-2.6 A3 3 0 0 1 -5.6 4 V-1 A2 2 0 0 1 -5 -3 Z' },
    { d: 'M-2.6 -3 V0.4 M0.2 -3 V0.4 M3 -3 V0.4', thin: true },
    { d: 'M-9.6 1 A9.6 9.6 0 0 1 9.6 1 M-7.4 -1.2 A7.6 7.6 0 0 1 7.4 -1.2', thin: true },
  ],
  flash: [{ d: 'M2.4 -10 L-5.4 1.2 L-0.6 1.2 L-3.2 10 L6 -2.2 L1.2 -2.2 L4.4 -10 Z', fill: true }, { d: 'M-9 -6 L-6.4 -4.6 M8.6 4.6 L6 3.4 M-8.4 6.6 L-6 5', thin: true }],
  stinger: [{ d: 'M-10 0 H6 M1.6 -4.4 L7.4 0 L1.6 4.4' }, { d: 'M-9.4 -5.2 H-3 M-9.4 5.2 H-3 M-6.6 -2.6 H-1.4 M-6.6 2.6 H-1.4', thin: true }],
  cloud: [{ d: 'M0.6 0 A0.6 0.6 0 1 1 -0.6 0 A2.4 2.4 0 1 1 4.2 0 A4.2 4.2 0 1 1 -4.2 0 A6 6 0 1 1 7.8 0 A7.8 7.8 0 1 1 -7.8 0' }],
  chain: [{ d: 'M-10 -2.6 H-6.4 A2.6 2.6 0 0 1 -6.4 2.6 H-10 A2.6 2.6 0 0 1 -10 -2.6 Z M-3.4 -2.6 H0.2 A2.6 2.6 0 0 1 0.2 2.6 H-3.4 A2.6 2.6 0 0 1 -3.4 -2.6 Z M3.2 -2.6 H6.8 A2.6 2.6 0 0 1 6.8 2.6 H3.2 A2.6 2.6 0 0 1 3.2 -2.6 Z' }, { d: 'M-6.6 0 H-3.2 M0 0 H3.4', thin: true }],
  // the stand's moves: an arrow come back round; a fist; blows in a rush, one over the next; a clock, its hands stopped
  standRecall: [{ d: 'M8 6 A8 8 0 1 0 -7 4 M-7 4 L-9.5 -1 M-7 4 L-2 2.5' }],
  standPunch: [{ d: 'M-7 -5 H3 A4 4 0 0 1 3 5 H-7 Z M-3 -5 V5 M1 -5 V5 M-7 -1 H-10 M-7 2.5 H-10' }],
  standOra: [{ d: 'M-10 -7 H2 M-7 -3.5 H6 M-10 0 H9 M-7 3.5 H6 M-10 7 H2' }, { d: 'M4 -9 L9 -7 M7 -1.5 L11 0 L7 1.5 M4 9 L9 7', thin: true }],
  standWorld: [{ d: 'M0 -9 A9 9 0 1 1 -0.01 -9 Z M0 0 V-6.5 M0 0 L4.5 2.6' }, { d: 'M0 -9 V-7.4 M9 0 H7.4 M0 9 V7.4 M-9 0 H-7.4', thin: true }],
  // a funnel: bands of it, narrowing and leaning as they go down
  tornado: [{ d: 'M-9 -8 Q0 -5.4 9 -8 M-7 -4.2 Q0.4 -1.8 7.4 -4.4 M-4.6 -0.4 Q0.8 1.6 5.6 -0.6 M-2.4 3.4 Q1 5 4 3.2 M-0.4 7 Q1.2 8.2 2.6 7' }],
};

const el = (tag, at, to) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); to?.appendChild(e); return e; };

/** One spell's medallion: what is drawn here, the painted one over it if it has one, and its key on a bead at its foot (the bar, and the book of spells). */
export function medallion(s, i, art = 'ui/', key = i < 9 ? i + 1 : i === 9 ? 0 : i === 10 ? '-' : i === 11 ? '=' : s.key === 'king' ? '[' : s.key === 'briar' ? ']' : '') {
  const it = document.createElement('div');
  it.className = 'spell'; it.style.setProperty('--c', s.colour); it.dataset.i = i;
  const svg = el('svg', { viewBox: '-20 -20 40 40' }, null);
  el('circle', { r: 18.6, class: 'disc' }, svg);
  el('circle', { r: 18.6, class: 'rim' }, svg);
  el('circle', { r: 15.8, class: 'rim in' }, svg);
  // (a mark on the rim for each side of the spell's own circle, as it is drawn in the meadow)
  for (let k = 0; k < s.sides; k++) { const a = (k / s.sides) * TAU - Math.PI / 2; el('path', { d: `M${P(15.8, a)}L${P(18.6, a)}`, class: 'tick' }, svg); }
  el('circle', { r: 18.6, class: 'gathered', pathLength: 1, transform: 'rotate(-90)' }, svg);
  const g = el('g', { class: 'emblem', transform: 'scale(1.02)' }, svg);
  for (const p of EMBLEMS[s.key] ?? []) el('path', { d: p.d, class: p.fill ? 'full' : p.dark ? 'dark' : p.thin ? 'thin' : '' }, g);
  it.appendChild(svg);
  // The painted medallion, over what is drawn here. If its picture is not there, the drawn one stands in for it.
  const img = document.createElement('img');
  img.alt = ''; img.draggable = false; img.decoding = 'async';
  img.addEventListener('load', () => it.classList.add('painted'));
  img.addEventListener('error', () => img.remove());
  // (a spell with no painted medallion of its own: the drawn one; its number's picture is another's, and not asked for)
  if (s.art !== false) { img.src = `${art}${s.art ?? i + 1}.webp`; it.appendChild(img); }
  const bead = document.createElement('i'); bead.dataset.keep = ''; bead.textContent = key; it.appendChild(bead);
  return it;
}

/** Fills `box` with the spells. Gives back `select(i)` and `charge(v)` (how far the spell in hand is gathered, 0 to 1). */
export function spellBar(box, spells, art = 'ui/') {
  if (!box) return { select() {}, charge() {} };
  box.innerHTML = '';
  const row = document.createElement('div'); row.className = 'row'; box.appendChild(row);
  const foot = box.id === 'spells', hand = null;
  let shL = null, shR = null;
  if (foot) {
    shL = document.createElement('span'); shL.className = 'sh sh-l'; shL.hidden = true; row.appendChild(shL);
  }
  const name = document.createElement('div'); name.className = 'name'; box.appendChild(name);
  const tipEl = document.createElement('div'); tipEl.className = 'tip';
  // (what the spell in hand does, said plainly: shown as it is taken in hand, and gone again after a while)
  const how = document.createElement('div'); how.className = 'how';
  // (the spells themselves are a row in the middle of the foot of the view, as the bar of a game of blocks is, whoever
  // plays' life over its left end and the name of the one in hand over its right: asked for, "pour la barre des
  // spells, remet un truc en ligne, partie inferieur de l'ecran avec la barre de vie au dessus à gauche, comme
  // minecraft". What is written of the one in hand stands beside the row, on its right. They were a wheel at the foot
  // on the right, the one in hand large at its heart (`hand`, made no more). The melee's bar and the stand's are rows
  // at the head of the view, and theirs under them.)
  if (foot) { const side = document.createElement('div'); side.className = 'side'; box.appendChild(side); side.appendChild(how); side.appendChild(tipEl); }
  else { box.appendChild(tipEl); box.appendChild(how); }
  const items = spells.map((s, i) => {
    const it = medallion(s, i, art);
    // (what it has yet to wait: a shadow that turns away, and the seconds)
    const cool = document.createElement('b'); cool.style.cssText = 'position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;font:700 15px Georgia,serif;color:#fff;text-shadow:0 1px 3px #000;pointer-events:none;'; it.appendChild(cool); it.cool = cool;
    row.appendChild(it);
    return it;
  });
  if (foot) {
    shR = document.createElement('span'); shR.className = 'sh sh-r'; shR.hidden = true; row.appendChild(shR);
  }
  let now = -1, told = 0, doesOf = null;
  // (which are carried, and on which keys: until it is said, all of them, in their order. One in hand that is on no
  // key is shown after the rest, for as long as it is in hand.)
  let carried = null;
  const labels = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '[', ']'];
  // (and one more may stand after those carried, in hand or not, with a key of its own: Mahoraga, once he is theirs)
  // (and another after him, likewise: his wheel carried, burden.js)
  let also = -1, alsoKey = '', also2 = -1, alsoKey2 = '';
  const lay = () => {
    if (carried) items.forEach((it, i) => { const slot = carried.indexOf(i); it.style.display = slot >= 0 || i === now || i === also || i === also2 ? '' : 'none'; it.style.order = slot >= 0 ? slot : i === also ? 97 : i === also2 ? 98 : 99; const b = it.querySelector('i'); if (b) b.textContent = slot >= 0 ? labels[slot] ?? '' : i === also ? alsoKey : i === also2 ? alsoKey2 : ''; });
    // (round the wheel: each one that is shown, in the order of its key, so far round it)
    const round = items.map((it, i) => ({ it, at: carried ? Number(it.style.order || 0) : i })).filter((x) => x.it.style.display !== 'none').sort((a, b) => a.at - b.at);
    round.forEach((x, k) => x.it.style.setProperty('--k', k)); row.style.setProperty('--n', Math.max(1, round.length));
    // (how many are in the row at the foot: whoever plays' life is stood over its left end by that, index.html)
    if (foot) document.documentElement.style.setProperty('--spells', Math.max(1, round.length));
  };
  lay();
  return {
    /** Which spells are carried, by key: the rest are not on the bar. */
    set(bar) { carried = [...bar]; lay(); },
    /** One more spell shown after those carried, and the key it is on (-1: none). */
    also(i, key = '') { if (i === also && key === alsoKey) return; also = i; alsoKey = key; lay(); },
    /** And one more after that one, with its key. */
    also2(i, key = '') { if (i === also2 && key === alsoKey2) return; also2 = i; alsoKey2 = key; lay(); },
    shoulders(leftHtml = '', rightHtml = '') {
      if (shL) { shL.innerHTML = leftHtml; shL.hidden = !leftHtml; }
      if (shR) { shR.innerHTML = rightHtml; shR.hidden = !rightHtml; }
    },
    /** A spell that goes on while another is in hand (his wheel, carried): its medallion lit for as long, whichever is in hand. */
    lit(i, on) { const it = items[i]; if (!it || Boolean(it.lit) === Boolean(on)) return; it.lit = Boolean(on); it.style.filter = on ? 'drop-shadow(0 0 0.9vh #ffe2a0) brightness(1.25)' : ''; },
    /** What each has yet to wait: [left, of] for each. */
    cools(list) { list.forEach(([left, of], i) => { const c = items[i]?.cool; if (!c) return; if (left > 0.05) { c.textContent = Math.ceil(left); c.style.background = `conic-gradient(#000c ${(left / of) * 360}deg, #0000 0)`; } else if (c.textContent) { c.textContent = ''; c.style.background = ''; } }); },
    /** Shown or not (the melee's bar takes its place). */
    shown(v) { box.style.display = v ? '' : 'none'; },
    select(i) {
      if (i === now) return;
      if (items[now]) { items[now].classList.remove('on'); items[now].style.removeProperty('--g'); }
      now = i; told = 0; lay();
      items[i]?.classList.add('on');
      name.textContent = spells[i]?.name ?? ''; name.style.setProperty('--c', spells[i]?.colour ?? '#fff');
      // (the name is written afresh each time, so that it is seen to change)
      name.classList.remove('in'); void name.offsetWidth; name.classList.add('in');
      // (and at the wheel's heart, the one in hand, large)
      if (hand) { hand.textContent = ''; if (spells[i]) { const m = medallion(spells[i], i, art, ''); m.classList.add('on'); hand.appendChild(m); } }
      // (and under it what it does, a line to each thing, and what it has to wait: spells.js `does`, `wait`)
      how.textContent = '';
      for (const line of doesOf?.(i) ?? spells[i]?.does ?? []) { const d = document.createElement('div'); d.textContent = line; how.appendChild(d); }
      if (spells[i]?.wait && how.firstChild) { const d = document.createElement('div'); d.className = 'wait'; d.textContent = spells[i].wait; how.appendChild(d); }
      how.classList.remove('in'); void how.offsetWidth; how.classList.add('in');
    },
    does(f) { doesOf = f; const i = now; if (i >= 0) { now = -1; this.select(i); } },
    /** The spell in hand is called otherwise for now (Mahoraga: at your side, or the ritual). */
    rename(text) { if (name.textContent !== text) name.textContent = text; },
    /** A line under its name: how it is used now. */
    tip(text) { if (tipEl.textContent !== text) tipEl.textContent = text; },
    /** The key a spell is on, as this keyboard has it written. */
    key(slot, text) { if (carried) { labels[slot] = text; lay(); } else { const b = items[slot]?.querySelector('i'); if (b) b.textContent = text; } },
    charge(v) {
      v = Math.max(0, Math.min(1, v));
      if (Math.abs(v - told) < 0.01 && !(v === 0 && told !== 0)) return;
      told = v; items[now]?.style.setProperty('--g', v.toFixed(2)); hand?.firstChild?.style.setProperty('--g', v.toFixed(2));
    },
  };
}
