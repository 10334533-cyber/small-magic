// You, at the top right of the title: your picture and your name, as Patch has them, and a way to your profile (the
// standings page: your bests at each level, your badges, your duels). Where what you wear will be chosen, later.
// Only on the title's first page; a guest has a plain mark and "Sign in", which opens the same page, where they can.
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const CSS = `
  #lobby #me { all: unset; position: absolute; top: 3.2vh; right: 3.6vh; display: flex; align-items: center; gap: 1.2vh; padding: .7vh 1.6vh .7vh .7vh; border-radius: 99px; cursor: pointer; color: #f6ead0; font-size: 2vh; letter-spacing: .08em; background: rgba(10,7,22,.42); box-shadow: inset 0 0 0 .14vh rgba(241,217,164,.28); text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); opacity: 0; pointer-events: none; transition: opacity .5s ease, background .2s, box-shadow .2s; }
  #lobby #me.on { opacity: 1; pointer-events: auto; }
  #lobby #me::before { content: none; }
  #lobby #me:hover, #lobby #me:focus-visible { background: rgba(10,7,22,.62); box-shadow: inset 0 0 0 .14vh rgba(241,217,164,.7); }
  #lobby #me .face { width: 4.4vh; height: 4.4vh; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-size: 2.1vh; background: hsl(var(--hue) 35% 30%); box-shadow: 0 0 0 .16vh rgba(241,217,164,.6); }
  #lobby #me .face img { width: 100%; height: 100%; object-fit: cover; }
  #lobby #me .face svg { width: 60%; height: 60%; fill: #f1d9a4; opacity: .85; }`;
const PERSON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.2-7 8.5-7s7.7 2.6 8.5 7z"/></svg>';

/** `root`: the title's menu. `open()`: the profile is asked for. */
export function createMeButton({ root, open }) {
  const el = document.createElement('button'); el.id = 'me'; el.type = 'button';
  el.innerHTML = `<style>${CSS}</style><span class="face" style="--hue:40">${PERSON}</span><span class="nm">Sign in</span>`;
  root.appendChild(el);
  el.addEventListener('click', (e) => { e.stopPropagation(); open(); });
  let shown = false, asked = 0;
  function draw(p) {
    const face = el.querySelector('.face'), nm = el.querySelector('.nm');
    if (!p) { face.style.setProperty('--hue', '40'); face.innerHTML = PERSON; nm.textContent = 'Sign in'; el.title = 'Your profile'; return; }
    const name = p.name ?? p.handle ?? 'You', letter = esc(name.trim()[0]?.toUpperCase() ?? '?');
    face.style.setProperty('--hue', String([...name].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7)));
    face.innerHTML = p.picture ? `<img src="${esc(p.picture)}" alt="">` : letter;
    face.querySelector('img')?.addEventListener('error', () => { face.textContent = name.trim()[0]?.toUpperCase() ?? '?'; }, { once: true });
    nm.textContent = name; el.title = 'Your profile';
  }
  // (who you are, read each time the title is shown, so a sign-in on the profile is there when you come back)
  const read = () => { const p = window.patch, n = ++asked; if (!p?.getPlayer) return; p.getPlayer().then((x) => { if (n === asked) draw(x ?? null); }, () => {}); };
  return {
    el,
    /** Shown on the title's first page only (and only where Patch is). */
    set shown(v) { v = Boolean(v) && Boolean(window.patch?.getPlayer); if (v) read(); shown = v; el.classList.toggle('on', v); },
    get shown() { return shown; },
  };
}
