// Which graphics card draws the game, and whether a faster one stands in the machine unused.
//
// The game asks for the fast card everywhere it can (the picture: powerPreference 'high-performance', main.js; the
// physics: the same of WebGPU, ruin.js). But what draws the picture is the browser's to choose, and on a laptop with
// two cards (one in the processor, one beside it) a browser on Windows very often draws every page on the slow one
// whatever the page asks: then the game is slow on a machine that could run it well, and says a card's name that is
// not the one its owner bought. A page cannot change that. It can find it out, and say how it is changed.
//
// Found out so: the name of what draws the picture is read (WEBGL_debug_renderer_info); WebGPU is asked for its
// fast card and for its sparing one, and says whose make each is. Two makes in the machine, and the picture drawn by
// the sparing one's: a faster card is unused. (Two cards of one make cannot be told apart this way, and are let be.)
//
//   findCards(gl)  →  { drawn, by, fast, spare, unused, how }
//     drawn    what draws the picture, as the browser names it, tidied ('' if it will not say)
//     by       whose make that is: 'nvidia', 'amd', 'intel', 'apple', … or ''
//     fast     the fast card, as far as WebGPU says: { make, name } or null
//     unused   true when a faster card is there and the picture is not drawn by it
//     how      what whoever plays can do about it, in a line (for this machine's system)

const makeOf = (s) => {
  const t = String(s ?? '').toLowerCase();
  if (/nvidia|geforce|quadro|\brtx\b|\bgtx\b/.test(t)) return 'nvidia';
  if (/\bamd\b|radeon|\bati\b|advanced micro/.test(t)) return 'amd';
  if (/intel|\biris\b|\buhd\b|hd graphics/.test(t)) return 'intel';
  if (/apple/.test(t)) return 'apple';
  if (/qualcomm|adreno/.test(t)) return 'qualcomm';
  if (/\barm\b|mali/.test(t)) return 'arm';
  return '';
};
/** A card that is part of a processor, by its name: Intel's (UHD, Iris, HD Graphics, Xe), AMD's (Radeon Graphics, Radeon 780M, Vega). */
const BUILT_IN = /intel.*(uhd|iris|hd graphics|xe graphics)|radeon(\(tm\))?\s*(graphics|\d{3,4}m\b|vega|r\d graphics)|vega \d+ graphics/i;
const MAKES = { nvidia: 'NVIDIA', amd: 'AMD Radeon', intel: 'Intel', apple: 'Apple', qualcomm: 'Qualcomm', arm: 'ARM' };
/** A card's name as a browser gives it, without what the browser wraps it in. */
export const tidy = (s) => {
  let t = String(s ?? '').replace(/^ANGLE \((.*)\)$/, '$1');
  const parts = t.split(/,\s*/); if (parts.length >= 2) t = parts[1];
  return t.replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s+Direct3D.*$/i, '').replace(/^ANGLE Metal Renderer:\s*/i, '').replace(/\(R\)|\(TM\)/gi, '').replace(/\s{2,}/g, ' ').trim();
};
const told = async (adapter) => { if (!adapter) return null; try { const i = adapter.info ?? (await adapter.requestAdapterInfo?.()); if (!i) return null; const make = makeOf(`${i.vendor} ${i.description}`); return { make, name: (i.description || MAKES[make] || i.vendor || '').trim() }; } catch { return null; } };

/** (`pretend`: as it would be found on a laptop drawing on its processor's chip with a fast card beside it: for looking at what is said then) */
export async function findCards(gl, pretend = false) {
  const named = gl.getExtension('WEBGL_debug_renderer_info');
  const raw = named ? String(gl.getParameter(named.UNMASKED_RENDERER_WEBGL)) : '';
  const out = { drawn: tidy(raw), by: makeOf(raw), fast: null, spare: null, unused: false, how: '' };
  if (pretend) { out.drawn = 'AMD Radeon 780M Graphics'; out.by = 'amd'; }
  const gpu = typeof navigator !== 'undefined' ? navigator.gpu : null;
  if (gpu) {
    const [hi, lo] = await Promise.all(['high-performance', 'low-power'].map((powerPreference) => gpu.requestAdapter({ powerPreference }).catch(() => null)));
    out.fast = await told(hi); out.spare = await told(lo);
  }
  if (pretend) { out.fast = { make: 'nvidia', name: 'NVIDIA GeForce RTX 4060' }; out.spare = { make: 'amd', name: 'AMD Radeon' }; }
  const f = out.fast?.make, s = out.spare?.make;
  // (two makes in the machine, and the picture drawn by the sparing one's; or drawn by a processor's own chip where
  // the fast card is plainly another's)
  out.unused = Boolean(f && out.by && f !== out.by && ((s && s !== f && s === out.by) || BUILT_IN.test(raw)));
  if (out.unused) {
    // (played in a browser, or in Patch's own app, which is one: whichever it is, that is what is to be set)
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '', app = /Electron|Patch\//i.test(ua), what = app ? 'the Patch app' : 'the app you play in (your browser, or the Patch app)';
    out.how = /Windows/i.test(ua) ? `In Windows, open Settings > System > Display > Graphics, add ${what}, set it to High performance, then restart it`
      : /Mac OS X/i.test(ua) ? `In System Settings > Battery, turn off automatic graphics switching, then restart ${app ? 'the Patch app' : 'your browser or the Patch app'}`
        : `Set ${what} to use the high-performance graphics card in your system settings, then restart it`;
  }
  return out;
}
/** What is said of it to whoever plays: a line for the view, or '' if there is nothing to say. */
export const cardLine = (c) => (c?.unused ? `The game is running on your slower graphics card (${c.drawn || MAKES[c.by]}), not your ${c.fast.name || MAKES[c.fast.make]} card` : '');
