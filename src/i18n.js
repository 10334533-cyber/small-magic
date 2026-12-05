// The game said in another tongue. English is what it is written in, everywhere (each module writes its own words
// on the page, as it always did); this stands between the page and whoever reads it. With another tongue chosen,
// every piece of writing put on the page is looked up as it is put there (a watch on the page: text, and the few
// attributes that are read) and, if it is known, said in that tongue; what is not known is left in English. Chosen
// again, English is put back: each piece keeps what it said. Nothing of this is done at all while English is chosen,
// unless Chinese has been chosen since the page was opened: the game keeps copies of some of what it wrote (the line
// of controls, read back off the page) and writes them again later, in whatever tongue they were read in; so what has
// been said in Chinese is remembered the other way about too (`back`), and a copy of it is known for what it is.
//
// The tongue is chosen at the top right of the way in and of the game's menu (a word for each to click), and kept
// (grimoire.lang). English unless another was chosen: never guessed from the browser. There are two besides English,
// Chinese and Spanish; from one of them to the other the page goes by way of English (each piece is put back as it
// was written, and said anew).
//
//   zh.js    WORDS: { 'English, as written': '中文' } (looked for whole, then without regard to capitals);
//            RULES: [[/^pattern (.+)$/, (m, t) => `… ${t(m[1])}`]] for what has a number or a name in it.
//   es.js    the same, in Spanish: every piece zh.js has, and the same rules.
// What is made of pieces joined by ' · ', or by wide spaces, is said piece by piece.
// `window.__i18n.missed` is every piece that had letters in it and was not known (for the tools: tools/texts.mjs).
import { RULES as ES_RULES, WORDS as ES } from './es.js';
import { RULES as ZH_RULES, WORDS as ZH } from './zh.js';

const KEY = 'grimoire.lang', NAMES = { en: 'English', es: 'Español', zh: '中文' };
const known = (W, rules) => ({ exact: new Map(Object.entries(W)), loose: new Map(Object.entries(W).map(([k, v]) => [k.toLowerCase(), v])), rules });
const TONGUES = { es: known(ES, ES_RULES), zh: known(ZH, ZH_RULES) };
const said = new WeakMap(), saidAttr = new WeakMap(), missed = new Set(), unknown = new Set(), back = new Map();
const ATTRS = ['title', 'aria-label', 'placeholder', 'data-tip'];
let lang = 'en';
try { const kept = localStorage.getItem(KEY); if (Object.hasOwn(TONGUES, kept)) lang = kept; } catch { /* nothing kept */ }

/** One piece, whole: said in the tongue chosen, or null if it is not known. */
function piece(key) {
  // (without regard to capitals, but for a letter or two by itself: a key's name is not a word)
  const T = TONGUES[lang]; if (!T) return null;
  let v = T.exact.get(key) ?? (key.length > 2 ? T.loose.get(key.toLowerCase()) : undefined);
  if (v !== undefined) return v;
  for (const [re, fn] of T.rules) { const m = key.match(re); if (m) { v = fn(m, (s) => say(s) ?? s); if (v != null) return v; } }
  return null;
}
/** What is written, said in the tongue chosen (null: left as it is). Its spaces before and after are kept. */
function say(src) {
  const key = src.trim();
  if (!key || !/[A-Za-z]/.test(key) || unknown.has(key) || back.has(key)) return null;
  const lead = src.slice(0, src.indexOf(key)), tail = src.slice(lead.length + key.length);
  let v = piece(key);
  if (v === null) {
    // (pieces joined: each said by itself, if any of them is known)
    const parts = key.split(/( · | {3,}|\s*\n\s*)/);
    if (parts.length > 1) { let any = false; const out = parts.map((p, i) => { if (i % 2) return p; const t = p.trim() ? piece(p.trim()) : null; if (t !== null) any = true; return t ?? p; }); if (any) v = out.join(''); }
  }
  if (v === null) { missed.add(key); if (unknown.size < 4000) unknown.add(key); return null; }
  // (what it was said as, kept the other way about; but not where that is itself a piece of the English, as a
  // Spanish word may be: such a one would be taken for a copy of this and never said)
  if (v !== key && !TONGUES.es.exact.has(v.trim()) && !TONGUES.zh.exact.has(v.trim())) back.set(v.trim(), key);
  return lead + v + tail;
}
/** A piece of text on the page: said in the tongue chosen, or put back as it was written. */
function text(n) {
  const rec = said.get(n);
  // (a copy the game made of something already said in Chinese: what it was in English, if it is one)
  const copy = () => { const k = n.data.trim(), was = k ? back.get(k) : undefined; return was === undefined ? null : n.data.replace(k, was); };
  if (lang === 'en') { if (rec && n.data === rec.out) n.data = rec.src; else { const was = copy(); if (was !== null) n.data = was; } said.delete(n); return; }
  if (rec && n.data === rec.out) return;
  // (a copy of what was said in a tongue, perhaps not the one now chosen: said in this one)
  { const was = copy(); if (was !== null) { const out = say(was) ?? was; said.set(n, { src: was, out }); if (n.data !== out) n.data = out; return; } }
  const src = n.data, out = say(src);
  if (out !== null && out !== src) { said.set(n, { src, out }); n.data = out; }
}
function attrs(e) {
  for (const a of ATTRS) {
    if (!e.hasAttribute?.(a)) continue;
    const recs = saidAttr.get(e) ?? {}, rec = recs[a], now = e.getAttribute(a);
    if (lang === 'en') { if (rec && now === rec.out) e.setAttribute(a, rec.src); continue; }
    if (rec && now === rec.out) continue;
    const out = say(now);
    if (out !== null && out !== now) { recs[a] = { src: now, out }; saidAttr.set(e, recs); e.setAttribute(a, out); }
  }
}
const skip = (e) => e.nodeName === 'SCRIPT' || e.nodeName === 'STYLE' || e.nodeName === 'CANVAS' || e.id === 'lang' || e.id === 'perf' || e.dataset?.keep !== undefined;
function all(root) {
  if (root.nodeType === 3) { if (!root.parentElement || !skip(root.parentElement)) text(root); return; }
  if (root.nodeType !== 1 || skip(root)) return;
  attrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: (n) => (n.nodeType === 1 && skip(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) text(n); else attrs(n); }
}
const watch = new MutationObserver((list) => {
  for (const m of list) {
    if (m.type === 'characterData') { if (m.target.parentElement && !m.target.parentElement.closest?.('#lang,#perf,[data-keep]')) text(m.target); }
    else if (m.type === 'attributes') { if (!skip(m.target)) attrs(m.target); }
    else for (const n of m.addedNodes) all(n);
  }
});
let watching = false;
function apply() {
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
  document.body?.classList.toggle('zh', lang === 'zh'); document.body?.classList.toggle('es', lang === 'es');
  if (!document.body) return;
  if (lang !== 'en' && !watching) { watching = true; watch.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS }); }
  // (English, and nothing ever said in Chinese here: no watch. Else it stays, to put back any copy the game writes later)
  if (lang === 'en' && watching && back.size === 0) { watching = false; watch.disconnect(); }
  unknown.clear();
  all(document.body);
  for (const b of document.querySelectorAll('#lang button')) b.classList.toggle('on', b.dataset.lang === lang);
}

/** The tongue chosen: 'en', 'es' or 'zh'. */
export const tongue = () => lang;
/** Chooses one, keeps it, and says the page again. */
export function setTongue(to) {
  const next = Object.hasOwn(TONGUES, to) ? to : 'en';
  // (from one tongue to another: first every piece as it was written)
  if (lang !== 'en' && next !== 'en' && next !== lang) { lang = 'en'; if (document.body) all(document.body); }
  lang = next;
  try { localStorage.setItem(KEY, lang); } catch { /* nowhere to keep it */ }
  apply();
}
/** A thing said in the tongue chosen, for whoever writes somewhere the page's watch does not see. */
export const t = (s) => (lang === 'en' ? s : say(s) ?? s);

// ---- where it is chosen: the top right of the way in, and of the game's menu ----
if (typeof document !== 'undefined') {
  const css = document.createElement('style');
  css.textContent = `
    #lang { position: fixed; top: 2.2vh; right: 2.4vh; z-index: 60; display: none; gap: 0.3vh; align-items: center; font: 600 1.7vh Georgia, 'Songti SC', 'Noto Serif SC', 'Microsoft YaHei', serif; letter-spacing: 0.08em; }
    body.launching #lang, body.menued #lang, body.titled #lang { display: flex; }
    body.shot #lang { display: none; }
    #lang button { all: unset; cursor: pointer; padding: 0.7vh 1.2vh; color: rgba(255, 244, 214, 0.5); border-bottom: 0.2vh solid transparent; transition: color 0.15s ease, border-color 0.15s ease; }
    #lang button:hover { color: rgba(255, 244, 214, 0.9); }
    #lang button.on { color: #ffe9a8; border-bottom-color: #ffe9a8; }
    #lang i { width: 0.12vh; height: 1.7vh; background: rgba(255, 244, 214, 0.25); }
    /* (Chinese: no wide spacing between its characters, nothing in italics, and a face that has them) */
    body.zh, body.zh button, body.zh input { font-family: Georgia, 'Songti SC', 'Noto Serif SC', 'Source Han Serif SC', 'SimSun', 'Microsoft YaHei', serif; }
    body.zh * { letter-spacing: 0.02em !important; font-style: normal !important; }
    /* (Spanish: a spell's name in the book's list is longer than its place is wide, and goes on two lines) */
    body.es #book .ent .nm { white-space: normal; width: calc(var(--u) * 12.2); text-align: center; line-height: 1.05; }`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'lang';
  el.innerHTML = Object.entries(NAMES).map(([k, name]) => `<button data-lang="${k}">${name}</button>`).join('<i></i>');
  el.addEventListener('click', (e) => { const b = e.target.closest?.('button'); if (b) { e.stopPropagation(); setTongue(b.dataset.lang); } });
  // (the game listens for the mouse on the page: a click here is not a cast, nor a choice of the menu's)
  for (const ev of ['mousedown', 'mouseup', 'pointerdown', 'pointerup']) el.addEventListener(ev, (e) => e.stopPropagation());
  const put = () => { document.body.appendChild(el); apply(); };
  if (document.body) put(); else addEventListener('DOMContentLoaded', put);
  window.__i18n = { missed, get tongue() { return lang; }, set: setTongue, say };
}
