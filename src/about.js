// What is said of the game wherever it is said: its name, who made what of it, and where a coffee can be bought for
// whoever goes on making it. Read by the way in (launch.js) and by the game's own menu (main.js).
/** The game's name. */
export const NAME = 'Small Magic';
/** The page where a coffee can be bought ('' : not offered). */
export const COFFEE = 'https://buymeacoffee.com/omaraminepr';
/** Where what is being made is shown as it is made: [what it is called, the name there, its address]. */
export const SOCIALS = [['Instagram', '@pmar_rr', 'https://instagram.com/pmar_rr'], ['X', '@pmar_ramp', 'https://x.com/pmar_ramp']];
/** Who made what (HTML: paragraphs). */
export const CREDITS = '<p><b>' + NAME + '</b> is made by blendi, with Patch.</p><p>Music: "Achaidh Cheide", "Enchanted Valley" and "Evening Fall (Harp)" by Kevin MacLeod (incompetech.com), licensed Creative Commons: By Attribution 4.0, creativecommons.org/licenses/by/4.0</p><p>The meadow, the staff, the spells and their circles are made in code. The medallions and the frame of a life are painted with image models.</p><p>The wizard and his moves are from Mixamo. The recordings are from the Sonniss GDC Game Audio Bundles.</p><p>Built on three.js, and on three-avbd by Steven Bobyn for what breaks.</p>';

// A game on Patch opens no other page: so where a coffee can be bought, and where its making is followed, are written
// out, each with a line that copies its address. The two pages, for either menu (`copied`: the address last copied).
const bare = (u) => u.replace(/^https?:\/\//, '');
const BACK = { do: 'back', text: 'Back' };
export const coffeePage = (copied) => ({
  title: 'Buy me a coffee',
  text: `<p>${NAME} is free, and made in what hours there are. If it pleases you, a coffee keeps it growing.</p><p class="link">${bare(COFFEE)}</p>`,
  lines: [{ do: 'copylink', link: COFFEE, text: copied === COFFEE ? 'Link copied' : 'Copy the link' }, BACK],
});
export const followPage = (copied) => ({
  title: 'Follow the development',
  text: `<p>What is being made is shown as it is made: new bosses, spells and places.</p><div class="keys">${SOCIALS.map(([n, h]) => `<i>${n}</i><span>${h}</span>`).join('')}</div>`,
  lines: [...SOCIALS.map(([n, , u]) => ({ do: 'copylink', link: u, text: copied === u ? `${n} link copied` : `Copy the ${n} link` })), BACK],
});
/** Copies an address, and says when it has (it may not be allowed: then it is there to be copied by hand). */
export const copyLink = (link, done) => { try { navigator.clipboard.writeText(link).then(() => done(link), () => {}); } catch { /* not allowed here */ } };
