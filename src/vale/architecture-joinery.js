// Interior faces of window and door surrounds. The jambs stand on solid wall,
// leaving the actual aperture, the escape sill and the overhead path intact.
import { dressEndWindow, dressSideWindow } from './rooms-drapery.js';

const straight = { detail: 1, trim: true };
const reveal = { detail: 2, trim: true };
const sides = [-1, 1];

export function insideFront(a) {
  const { trim, paint, bottom, floor, windows, open, halfDoor, halfD, wall, face, sill, head, jambs, header, style } = a;
  const inside = face * (halfD - wall);
  const at = (inset) => inside - face * inset;
  const oak = style === 'academy' ? '#76513b' : paint.beam;
  if (open) {
    // The rear shop transoms and the three Hushwood doorways already have
    // their own boards. Stop short of the lintel on that side.
    if (style !== 'cabin' || face === 1) {
      for (const k of sides) {
        const x = k * (halfDoor + 0.078);
        trim(jambs[k], x, bottom + 1.286, at(0.043), 0.147, 2.572, 0.107, oak, 'moulding', reveal);
      }
      if (floor || face === 1)
        trim(header, 0, bottom + 2.675, at(0.058), 2 * halfDoor + 0.37, 0.157, 0.139, oak, 'moulding', reveal);
    }
  }
  for (const w of windows) {
    const { x, width, id, centre, pier, lintel = header } = w;
    const shade = centre ? paint.floor : oak;
    const cap = centre ? 0.153 : 0.124;
    const insideFrame = centre || w.glazed ? straight : reveal;
    trim(lintel, x, bottom + head + 0.086, at(0.046), width + 0.32, cap, 0.137, shade, 'moulding', insideFrame);
    trim(id, x, bottom + sill - 0.064, at(0.073), width + 0.287, 0.111, 0.164, shade, 'moulding', insideFrame);
    for (const k of sides) {
      const parent = centre ? jambs[k] : k === Math.sign(x) ? pier : jambs[-k];
      trim(
        parent,
        x + k * (width * 0.5 + 0.056),
        bottom + (sill + head) * 0.5,
        at(0.041),
        0.111,
        head - sill + 0.052,
        0.103,
        oak,
        'moulding',
        insideFrame
      );
    }
    if (!floor) continue;

    // A panel below each high sill makes a continuous waist height with the
    // existing long-wall oak dado. Each section drops with its own sill.
    trim(id, x, bottom + 0.326, at(0.026), width + 0.115, 0.639, 0.068, paint.floor, 'panel', reveal);
    trim(id, x, bottom + 0.059, at(0.056), width + 0.129, 0.118, 0.083, oak, 'wood', reveal);
  }
  if (floor) dressEndWindow(a);
}

export function insideSide(a, side, floor, bottom, bay) {
  const { trim, id, paint, halfW, wall } = a;
  const x = side * (halfW - wall - 0.053),
    end = id + '/side-' + floor + '-' + side;
  const oak = paint.beam;
  const frame = floor ? straight : reveal;
  trim(end + '-lintel', x, bottom + 2.502, 0, 0.138, 0.154, bay + 0.289, oak, 'moulding', frame);
  for (const k of sides)
    trim(end + '-' + k, x, bottom + 1.655, k * (bay * 0.5 + 0.054), 0.121, 1.55, 0.104, oak, 'moulding', frame);
  if (floor) {
    // Continue the existing wainscot along the solid part of the sill.
    const inset = side * (halfW - wall - 0.035);
    trim(end + '-sill', inset, bottom + 0.34, 0, 0.075, 0.68, bay, paint.floor, 'panel', reveal);
    trim(end + '-sill', inset, bottom + 0.72, 0, 0.14, 0.077, bay, oak, 'wood', reveal);
    dressSideWindow(a, side, bay, end);
  }
}
