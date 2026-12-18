// Keep the flame at the original lighting anchor. The light and all its
// fittings fall with their actual joist. On Low the glass itself has a
// painted cap, which also avoids a visible change at trim distance.
import { drum, cap, orb } from './buildings-kit.js';

const iron = '#483436', copper = '#944a2d', brass = '#ad7736';
export function hangingLight(a, parent, x, y, z, length, upstairs = false) {
  const { trim, trade, style, variant } = a;
  const maritime = style === 'port' || trade === 'rope' || trade === 'fish';
  const scholar = style === 'academy' || trade === 'books';
  const opal = scholar || (!maritime && upstairs && variant % 2 === 0);
  const paper = !opal && !maritime && (upstairs || !a.tall || trade === 'cloth' || trade === 'herbs');
  const kind = maritime ? 'watchGlass' : opal ? 'moonGlass' : paper ? 'silkGlass' : 'guildGlass';
  const colour = maritime ? '#ffbd6b' : opal ? '#ffda96' : paper ? '#ff9849' : '#ffb357';
  const metal = maritime ? '#476961' : opal ? brass : paper ? iron : copper;
  const w = maritime ? .339 : opal ? .446 : paper ? .369 : .378;
  const h = maritime ? .397 : opal ? .39 : paper ? .443 : .366;
  const round = opal || paper;
  const flange = w * (round ? .725 : 1.071);
  const mount = { geometry: drum, detail: 2 };
  trim(parent, x, y+length*.5, z, .035, length, .035, iron, 'metal');
  trim(parent, x, y, z, w, h, w, colour, kind, {
    geometry: round ? orb : drum, light: true, pendant: true, yaw: .21+.56*variant,
  });

  // The two rolled edges and the punched base are shaded on the same
  // two cylinders as the collar and foot. No separate rings or decals.
  const rise = h * (round ? .42 : .477);
  trim(parent, x, y+rise, z, flange, .054, flange, metal, 'lampCollar', mount);
  trim(parent, x, y-rise, z, flange, .055, flange, metal, 'lampCollar', mount);
  trim(parent, x, y+rise+.066, z, flange*1.019, .096, flange*1.019, metal, 'lampCollar',
    { geometry: cap, detail: 2 });
  trim(parent, x, y+length-.069, z, .081, .138, .081, metal, 'metal', { geometry: drum, detail: 3 });
  if (opal) trim(parent, x, y-rise-.059, z, .069, .087, .069, brass, 'metal', { geometry: orb, detail: 3 });
}
