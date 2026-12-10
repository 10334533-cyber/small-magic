// The title's menu: the game's name, and under it one line of choices down the left of the view, so that the meadow
// has the rest. A small light marks the choice. It is told what its pages are and nothing else: each page is asked
// for afresh whenever it is drawn (`pages[name]()`), and gives back
//   title   a word for the page, written small under the name ('' on the first page)
//   text    what is written above its choices (HTML), if anything
//   lines   its choices: { do, text, value, off, on, rules }
//             do      what choosing it does (handed to `act`); 'back' is also what Esc does
//             value   what it is set to now, written beside it
//             off     it cannot be chosen (and is passed over)
//             on      it is the one in force (of a list to pick one from)
//             slide   it is a measure, 0 to 1, drawn as a bar: slid by the mouse or a finger, a tenth at a time
//                     by the left and right arrows (or a pad's), and a tenth on and round again when chosen;
//                     `act` is handed what it is set to as its third
//   after   what is written under them (HTML)
//   esc     what Esc does here, if not 'back' (the name of one of its choices' `do`)
// Moved by the arrows or W and S, chosen by Enter or Space, left by Esc; or by the mouse. `hear(what)` is told of
// every move, choice and going back, for whoever makes a sound of it; `marked(line, page)` of the line the light is
// on, whenever that changes, for whoever shows something of it.
// On a phone held on its side (index.html says when, by the screen alone) a page that can be gone back from wears its
// way back at its head, always in reach: `.up`, which does what Esc does; the root is `sub` while there is one.
export function createMenu({ root, name, under = '', pages, act, hear = () => {}, marked = () => {}, leaving = () => {} }) {
  let page = null, at = 0, lines = [], esc = 'back', listening = null;
  const kept = {};
  root.innerHTML = `<div class="col"><h1>${name}</h1><div class="under">${under}</div><div class="head"><div class="up" role="button" tabindex="0"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 L8 12 L14.5 18.5"/></svg><span>Back</span></div><div class="page"></div></div><div class="body"></div></div><div class="foot">Arrows move &middot; Enter chooses &middot; Esc goes back</div>`;
  const el = { page: root.querySelector('.page'), body: root.querySelector('.body'), foot: root.querySelector('.foot') };
  const button = (i) => el.body.querySelector(`button[data-i="${i}"]`);
  const can = (i) => lines[i] && !lines[i].off && !lines[i].heading && Boolean(button(i)?.getClientRects().length);
  const mark = (scroll = false) => {
    for (const b of el.body.querySelectorAll('button')) b.classList.toggle('at', Number(b.dataset.i) === at);
    if (scroll) button(at)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    marked(lines[at] ?? null, page);
  };
  function row(l, i) {
    if (l.heading) return `<div class="sect">${l.heading}</div>`;
    const cls = [l.on && 'on', l.bind && 'bind-row', l.listening && 'listening'].filter(Boolean).join(' ');
    const label = l.bind ? `<span class="lbl">${l.text}</span><span class="kcap"${l.keepKey && !l.listening ? ' data-keep' : ''}>${l.listening ? 'Press a key…' : l.keyHtml}</span>` : l.text;
    return `<button data-i="${i}"${cls ? ` class="${cls}"` : ''}${l.do ? ` data-do="${l.do}"` : ''}${l.bind ? ` data-bind="${l.bind}"` : ''}${l.rules ? ` data-rules="${l.rules}"` : ''}${l.off ? ' disabled' : ''}>${label}${l.slide !== undefined ? `<span class="slide" style="--p:${Math.round(Math.max(0, Math.min(1, l.slide)) * 100)}"></span>` : ''}${l.value ? `<small>${l.value}</small>` : ''}</button>`;
  }
  function draw() {
    if (!page || !pages[page]) return;
    const p = pages[page](), scroll = el.body.scrollTop;
    lines = (p.lines ?? []).filter(Boolean); esc = p.esc ?? 'back';
    // (where it was left; or, the first time, on the one in force, if the page is a list to pick one from)
    at = kept[page] ?? Math.max(0, lines.findIndex((l) => l.on));
    el.page.textContent = p.title ?? '';
    root.classList.toggle('sub', esc === 'back' && lines.some((l) => l.do === 'back' && !l.off));
    el.body.innerHTML = `${p.text ?? ''}<div class="list">${lines.map(row).join('')}</div>${p.after ?? ''}`;
    if (!can(at)) at = lines.findIndex((_, i) => can(i));
    mark();
    el.body.scrollTop = scroll;
  }
  function go(to, scroll = false) { if (!can(to)) return; if (to === at) { if (scroll) mark(true); return; } at = to; kept[page] = at; mark(scroll); hear('move'); }
  function step(by) { for (let k = 1; k <= lines.length; k++) { const i = (at + by * k + lines.length * (k + 1)) % lines.length; if (can(i)) return go(i, true); } }
  function choose(i = at) {
    const l = lines[i];
    if (!l || l.off || l.heading) return;
    kept[page] = i;
    hear(l.do === 'back' ? 'back' : 'choose', l);
    // (a measure chosen goes a tenth on, and from all of it to none)
    if (l.slide !== undefined) { act(l, page, l.slide >= 0.995 ? 0 : tenth(l.slide + 0.1)); return; }
    act(l, page);
  }
  // (a measure: to the nearest tenth, or twentieth under a hand; a step of it by a key; set from where a hand is on its bar)
  const tenth = (v) => Math.max(0, Math.min(1, Math.round(v * 10) / 10));
  function nudge(by) {
    const l = lines[at];
    if (!can(at)) return false;
    if (l.step) { hear('move'); act(l, page, by); return true; }
    if (l.slide === undefined) return false;
    const to = tenth(l.slide + by * 0.1);
    if (to !== l.slide) { hear('move'); act(l, page, to); }
    return true;
  }
  let sliding = -1, slid = false;
  const slideTo = (e) => {
    const l = lines[sliding], bar = el.body.querySelector(`button[data-i="${sliding}"] .slide`); if (!l || !bar) return;
    const r = bar.getBoundingClientRect(), to = Math.max(0, Math.min(1, Math.round(((e.clientX - r.left) / Math.max(1, r.width)) * 20) / 20));
    if (Math.abs(to - l.slide) > 1e-6) act(l, page, to);
  };
  root.addEventListener('pointerdown', (e) => { slid = false; if (listening) return; const bar = e.target.closest?.('.slide'), b = bar?.closest('button'); if (!b || b.disabled) return; e.preventDefault(); sliding = Number(b.dataset.i); slid = true; go(sliding); slideTo(e); });
  addEventListener('pointermove', (e) => { if (sliding >= 0 && page !== null) slideTo(e); });
  for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { sliding = -1; });
  const back = () => { const i = lines.findIndex((l) => l.do === esc && !l.off); if (i >= 0) choose(i); };
  root.addEventListener('mousemove', (e) => { if (listening) return; const b = e.target.closest?.('button'); if (b && !b.disabled) go(Number(b.dataset.i)); });
  root.addEventListener('click', (e) => { if (listening || slid) { slid = false; return; } if (e.target.closest?.('.up')) { back(); return; } const b = e.target.closest?.('button'); if (b && !b.disabled) choose(Number(b.dataset.i)); });
  let hiding = 0;
  return {
    get page() { return page; },
    get shown() { return page !== null; },
    /** Shows a page (its choice is where it was left). */
    show(to, reset = false) {
      clearTimeout(hiding);
      if (reset) delete kept[to];
      const fresh = page === null, changing = page !== to;
      if (changing) leaving(page);
      page = to;
      root.hidden = false;
      if (fresh) void root.offsetWidth;
      root.classList.remove('gone');
      draw();
      if (changing) el.body.scrollTop = 0;
    },
    /** What is written at its foot: how it is moved and chosen in, by what is in hand. */
    foot(html) { el.foot.innerHTML = html; },
    /** Draws the page again: what it says has changed. */
    draw,
    hide() { if (page === null) return; leaving(page); page = null; root.classList.add('gone'); hiding = setTimeout(() => { root.hidden = true; }, 700); },
    setListening(v) { listening = v; },
    /** A key: true if the menu took it. */
    key(e) {
      if (page === null) return false;
      if (listening) return true;
      const c = e.code;
      if (c === 'ArrowUp' || c === 'KeyW') step(-1);
      else if (c === 'ArrowDown' || c === 'KeyS') step(1);
      else if (c === 'ArrowLeft' || c === 'KeyA') return nudge(-1);
      else if (c === 'ArrowRight' || c === 'KeyD') return nudge(1);
      else if (c === 'Home') go(lines.findIndex((_, i) => can(i)), true);
      else if (c === 'End') go(lines.findLastIndex((_, i) => can(i)), true);
      else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') { if (!e.repeat) { if (e.target?.closest?.('.up')) back(); else choose(); } }
      else if (c === 'Escape' || c === 'Backspace') { if (!e.repeat) back(); }
      else return false;
      return true;
    },
  };
}
