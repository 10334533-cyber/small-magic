// You, at the top right of the title: your picture alone, as Patch has it, and a way to your profile (the
// standings page: your bests at each level, your badges, your duels).
// While you stand on a podium (badges.js `placesOf`), the crown you hold sits on your picture, in its place's colour:
// the best of them, and of those the longest kept (all time, then the week, then the day).
// Only on the title's first page; a guest has a plain mark, which opens the same page, where they can sign in.
import { emblem, nth } from './badges.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
  #lobby #me { all: unset; position: absolute; top: 3.2vh; right: 3.6vh; display: grid; place-items: center; padding: .5vh; border-radius: 50%; cursor: pointer; color: #f6ead0; font-size: 2vh; letter-spacing: .08em; background: rgba(10,7,22,.42); box-shadow: inset 0 0 0 .14vh rgba(241,217,164,.28); text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); opacity: 0; pointer-events: none; transition: opacity .5s ease, background .2s, box-shadow .2s; }
  #lobby #me.on { opacity: 1; pointer-events: auto; }
  #lobby #me::before { content: none; }
  #lobby #me:hover, #lobby #me:focus-visible { background: rgba(10,7,22,.62); box-shadow: inset 0 0 0 .14vh rgba(241,217,164,.7); }
  #lobby #me .face { width: 5.2vh; height: 5.2vh; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 2.1vh; background: hsl(var(--hue) 35% 30%); box-shadow: 0 0 0 .16vh rgba(241,217,164,.6); }
  #lobby #me .face img { width: 100%; height: 100%; object-fit: cover; }
  #lobby #me .face svg { width: 60%; height: 60%; fill: #f1d9a4; opacity: .85; }
  #lobby #me .worn { position: absolute; left: 50%; top: -1.9vh; width: 3.6vh; height: 3.6vh; margin-left: -1.8vh; overflow: visible; rotate: 14deg; translate: 1.2vh 0; filter: drop-shadow(0 0 .7vh rgba(255,200,110,.6)) drop-shadow(0 .2vh .4vh rgba(8,4,14,.9)); animation: me-worn .5s cubic-bezier(.2,.7,.2,1) both; }
  @keyframes me-worn { from { opacity: 0; translate: 1.2vh -.8vh; } }`;
const PERSON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.2-7 8.5-7s7.7 2.6 8.5 7z"/></svg>';

/** `root`: the title's menu. `open()`: the profile is asked for. */
export function createMeButton({ root, open, held = async () => null }) {
  const el = document.createElement('button'); el.id = 'me'; el.type = 'button';
  el.innerHTML = `<style>${CSS}</style><span class="face" style="--hue:40">${PERSON}</span>`;
  root.appendChild(el);
  el.addEventListener('click', (e) => { e.stopPropagation(); open(); });
  let shown = false, asked = 0;
  function draw(p) {
    const face = el.querySelector('.face');
    if (!p) { face.style.setProperty('--hue', '40'); face.innerHTML = PERSON; el.title = 'Sign in'; el.setAttribute('aria-label', 'Sign in'); return; }
    const name = p.name ?? p.handle ?? 'You', letter = esc(name.trim()[0]?.toUpperCase() ?? '?');
    face.style.setProperty('--hue', String([...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)));
    face.innerHTML = p.picture ? `<img src="${esc(p.picture)}" alt="">` : letter;
    face.querySelector('img')?.addEventListener('error', () => { face.textContent = name.trim()[0]?.toUpperCase() ?? '?'; }, { once: true });
    el.title = name; el.setAttribute('aria-label', 'Your profile');
  }
  // (who you are, read each time the title is shown, so a sign-in on the profile is there when you come back)
  const read = () => {
    const p = window.patch, n = ++asked; if (!p?.getPlayer) return;
    p.getPlayer().then((x) => { if (n === asked) { draw(x ?? null); if (x) held().then((h) => { if (n === asked) wear(h); }, () => {}); else wear(null); } }, () => {});
  };
  const EMB = { all: 'allCrown', ranked: 'rankCrown', week: 'weekCrown', duel: 'duelCrown', day: 'dayCrown' }, SAID = { all: 'of all time', ranked: 'on Ranked', week: 'this week', duel: 'in duels this week', day: 'today' };
  function wear(h) {
    el.querySelector('.worn')?.remove();
    const top = Object.entries(h ?? {}).filter(([, x]) => x).sort(([a, x], [b, y]) => x.place - y.place || Object.keys(EMB).indexOf(a) - Object.keys(EMB).indexOf(b))[0];
    if (!top) return;
    const [k, { place }] = top;
    el.insertAdjacentHTML('beforeend', emblem(EMB[k], { cls: 'worn', place, width: 1.9, label: `${nth(place)} ${SAID[k]}` }));
  }
  return {
    el,
    /** Shown on the title's first page only (and only where Patch is). */
    set shown(v) { v = Boolean(v) && Boolean(window.patch?.getPlayer); if (v) read(); shown = v; el.classList.toggle('on', v); },
    get shown() { return shown; },
  };
}
